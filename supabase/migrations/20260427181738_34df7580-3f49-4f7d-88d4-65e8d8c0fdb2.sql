
-- Add hearts regen tracking to profiles
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS last_heart_lost_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS total_xp INTEGER NOT NULL DEFAULT 0;

-- Backfill total_xp from current xp
UPDATE public.profiles SET total_xp = xp WHERE total_xp = 0 AND xp > 0;

-- Realtime for battles
ALTER TABLE public.battles REPLICA IDENTITY FULL;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'battles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.battles;
  END IF;
END $$;

-- Index for leaderboards
CREATE INDEX IF NOT EXISTS idx_profiles_total_xp ON public.profiles(total_xp DESC);
CREATE INDEX IF NOT EXISTS idx_test_sessions_subject_score ON public.test_sessions(subject_id, score DESC);
CREATE INDEX IF NOT EXISTS idx_game_scores_game_score ON public.game_scores(game_type, score DESC);

-- Function: spend gems to refill hearts
CREATE OR REPLACE FUNCTION public.refill_hearts_with_gems()
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prof public.profiles;
BEGIN
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  IF prof.gems < 50 THEN
    RAISE EXCEPTION 'not enough gems';
  END IF;
  UPDATE public.profiles 
    SET gems = gems - 50, hearts = 5, last_heart_lost_at = NULL, updated_at = now()
    WHERE user_id = auth.uid()
    RETURNING * INTO prof;
  RETURN prof;
END;
$$;

-- Function: regenerate hearts based on time (call from client on load)
CREATE OR REPLACE FUNCTION public.regenerate_hearts()
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prof public.profiles;
  minutes_passed INTEGER;
  hearts_to_add INTEGER;
BEGIN
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  IF prof.hearts >= 5 OR prof.last_heart_lost_at IS NULL THEN
    RETURN prof;
  END IF;
  minutes_passed := EXTRACT(EPOCH FROM (now() - prof.last_heart_lost_at)) / 60;
  hearts_to_add := LEAST(5 - prof.hearts, FLOOR(minutes_passed / 30)::INTEGER);
  IF hearts_to_add > 0 THEN
    UPDATE public.profiles 
      SET hearts = hearts + hearts_to_add,
          last_heart_lost_at = CASE WHEN hearts + hearts_to_add >= 5 THEN NULL ELSE last_heart_lost_at + (hearts_to_add * INTERVAL '30 minutes') END,
          updated_at = now()
      WHERE user_id = auth.uid()
      RETURNING * INTO prof;
  END IF;
  RETURN prof;
END;
$$;

-- Function: lose a heart (called on wrong answer)
CREATE OR REPLACE FUNCTION public.lose_heart()
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prof public.profiles;
BEGIN
  UPDATE public.profiles 
    SET hearts = GREATEST(0, hearts - 1),
        last_heart_lost_at = COALESCE(last_heart_lost_at, now()),
        updated_at = now()
    WHERE user_id = auth.uid()
    RETURNING * INTO prof;
  RETURN prof;
END;
$$;

-- Function: award xp + update streak
CREATE OR REPLACE FUNCTION public.award_xp(_xp INTEGER)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prof public.profiles;
  today DATE := CURRENT_DATE;
  new_streak INTEGER;
BEGIN
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  IF prof.last_streak_date = today THEN
    new_streak := prof.streak_days;
  ELSIF prof.last_streak_date = today - INTERVAL '1 day' THEN
    new_streak := prof.streak_days + 1;
  ELSE
    new_streak := 1;
  END IF;
  UPDATE public.profiles 
    SET xp = xp + _xp,
        total_xp = total_xp + _xp,
        level = 1 + ((total_xp + _xp) / 100),
        streak_days = new_streak,
        last_streak_date = today,
        updated_at = now()
    WHERE user_id = auth.uid()
    RETURNING * INTO prof;
  -- Upsert daily streak entry
  INSERT INTO public.user_streaks (user_id, streak_date, xp_earned, activities_count)
    VALUES (auth.uid(), today, _xp, 1)
    ON CONFLICT DO NOTHING;
  RETURN prof;
END;
$$;

-- Unique constraint for streaks
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_streaks_unique ON public.user_streaks(user_id, streak_date);
