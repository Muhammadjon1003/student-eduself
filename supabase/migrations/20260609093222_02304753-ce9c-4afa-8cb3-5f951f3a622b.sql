
-- 1. Add new columns to profiles for coin economy tracking
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS coins_xp_milestones_claimed integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_weekly_bonus_at timestamptz;

-- 2. Entitlements table (purchased items / passes)
CREATE TABLE IF NOT EXISTS public.user_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  expires_at timestamptz,
  uses_left integer,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_entitlements TO authenticated;
GRANT ALL ON public.user_entitlements TO service_role;

ALTER TABLE public.user_entitlements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users read own entitlements"
  ON public.user_entitlements FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "service writes entitlements"
  ON public.user_entitlements FOR ALL
  TO service_role USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_user_entitlements_uid_kind ON public.user_entitlements(user_id, kind);

-- 3. Award XP milestone coins (every 1000 XP = 2 coins)
CREATE OR REPLACE FUNCTION public.claim_xp_milestone_coins()
RETURNS public.profiles
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  prof public.profiles;
  earned integer;
  coins_to_add integer;
BEGIN
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  earned := FLOOR(COALESCE(prof.total_xp, 0) / 1000);
  IF earned > COALESCE(prof.coins_xp_milestones_claimed, 0) THEN
    coins_to_add := (earned - prof.coins_xp_milestones_claimed) * 2;
    UPDATE public.profiles
      SET gems = COALESCE(gems,0) + coins_to_add,
          coins_xp_milestones_claimed = earned,
          updated_at = now()
      WHERE user_id = auth.uid()
      RETURNING * INTO prof;
  END IF;
  RETURN prof;
END; $$;

-- 4. Weekly bonus: +1 coin if user has 7 distinct streak days in last 7 days, claimable once per 7d
CREATE OR REPLACE FUNCTION public.claim_weekly_bonus()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  prof public.profiles;
  active_days integer;
BEGIN
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  IF prof.last_weekly_bonus_at IS NOT NULL AND prof.last_weekly_bonus_at > now() - interval '7 days' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'already_claimed',
      'next_at', prof.last_weekly_bonus_at + interval '7 days');
  END IF;
  SELECT COUNT(DISTINCT streak_date) INTO active_days
    FROM public.user_streaks
    WHERE user_id = auth.uid()
      AND streak_date >= (CURRENT_DATE - 6);
  IF active_days < 7 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_enough_days', 'active_days', active_days);
  END IF;
  UPDATE public.profiles
    SET gems = COALESCE(gems,0) + 1,
        last_weekly_bonus_at = now(),
        updated_at = now()
    WHERE user_id = auth.uid()
    RETURNING * INTO prof;
  RETURN jsonb_build_object('ok', true, 'coins', prof.gems);
END; $$;

-- 5. Refill hearts with 1 coin (or free if Pro)
CREATE OR REPLACE FUNCTION public.refill_hearts_with_coin()
RETURNS public.profiles
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE prof public.profiles;
BEGIN
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  IF prof.is_pro AND prof.pro_expires_at > now() THEN
    UPDATE public.profiles SET hearts = 5, last_heart_lost_at = NULL, updated_at = now()
      WHERE user_id = auth.uid() RETURNING * INTO prof;
    RETURN prof;
  END IF;
  IF COALESCE(prof.gems,0) < 1 THEN
    RAISE EXCEPTION 'not enough coins';
  END IF;
  UPDATE public.profiles
    SET gems = gems - 1, hearts = 5, last_heart_lost_at = NULL, updated_at = now()
    WHERE user_id = auth.uid() RETURNING * INTO prof;
  RETURN prof;
END; $$;

-- 6. Generic purchase: spend coins and grant an entitlement
CREATE OR REPLACE FUNCTION public.purchase_entitlement(
  _kind text,
  _cost integer,
  _duration_hours integer DEFAULT NULL,
  _uses integer DEFAULT NULL,
  _metadata jsonb DEFAULT '{}'::jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  prof public.profiles;
  ent public.user_entitlements;
  expires timestamptz;
BEGIN
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  IF COALESCE(prof.gems,0) < _cost THEN
    RAISE EXCEPTION 'not enough coins';
  END IF;
  IF _duration_hours IS NOT NULL THEN
    expires := now() + make_interval(hours => _duration_hours);
  END IF;
  -- If an existing active entitlement of the same kind exists, extend / top up
  SELECT * INTO ent FROM public.user_entitlements
    WHERE user_id = auth.uid() AND kind = _kind
      AND (expires_at IS NULL OR expires_at > now())
    ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN
    UPDATE public.user_entitlements
      SET expires_at = CASE
            WHEN expires IS NULL THEN ent.expires_at
            WHEN ent.expires_at IS NULL OR ent.expires_at < now() THEN expires
            ELSE ent.expires_at + make_interval(hours => _duration_hours)
          END,
          uses_left = CASE WHEN _uses IS NULL THEN ent.uses_left
                           ELSE COALESCE(ent.uses_left,0) + _uses END,
          metadata = ent.metadata || _metadata
      WHERE id = ent.id RETURNING * INTO ent;
  ELSE
    INSERT INTO public.user_entitlements (user_id, kind, expires_at, uses_left, metadata)
      VALUES (auth.uid(), _kind, expires, _uses, _metadata)
      RETURNING * INTO ent;
  END IF;
  UPDATE public.profiles SET gems = gems - _cost, updated_at = now()
    WHERE user_id = auth.uid() RETURNING * INTO prof;
  RETURN jsonb_build_object('ok', true, 'coins', prof.gems,
    'entitlement', row_to_json(ent));
END; $$;

-- 7. Active entitlements list
CREATE OR REPLACE FUNCTION public.get_active_entitlements()
RETURNS SETOF public.user_entitlements
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.user_entitlements
    WHERE user_id = auth.uid()
      AND (expires_at IS NULL OR expires_at > now())
      AND (uses_left IS NULL OR uses_left > 0);
$$;

-- 8. Consume one use of a usage-limited entitlement (uni-prediction views)
CREATE OR REPLACE FUNCTION public.consume_entitlement(_kind text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ent public.user_entitlements;
BEGIN
  SELECT * INTO ent FROM public.user_entitlements
    WHERE user_id = auth.uid() AND kind = _kind
      AND (expires_at IS NULL OR expires_at > now())
      AND uses_left IS NOT NULL AND uses_left > 0
    ORDER BY created_at ASC LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'no_uses');
  END IF;
  UPDATE public.user_entitlements SET uses_left = uses_left - 1
    WHERE id = ent.id RETURNING * INTO ent;
  RETURN jsonb_build_object('ok', true, 'uses_left', ent.uses_left);
END; $$;

-- 9. Modify award_xp to auto-grant milestone coins on each XP award
CREATE OR REPLACE FUNCTION public.award_xp(_xp integer)
RETURNS public.profiles
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  prof public.profiles;
  today DATE := CURRENT_DATE;
  new_streak INTEGER;
  capped_xp INTEGER;
  earned_milestones INTEGER;
  add_coins INTEGER := 0;
BEGIN
  capped_xp := GREATEST(0, LEAST(COALESCE(_xp, 0), 200));
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  IF prof.last_streak_date = today THEN new_streak := prof.streak_days;
  ELSIF prof.last_streak_date = today - INTERVAL '1 day' THEN new_streak := prof.streak_days + 1;
  ELSE new_streak := 1; END IF;

  earned_milestones := FLOOR((prof.total_xp + capped_xp) / 1000);
  IF earned_milestones > COALESCE(prof.coins_xp_milestones_claimed, 0) THEN
    add_coins := (earned_milestones - COALESCE(prof.coins_xp_milestones_claimed,0)) * 2;
  END IF;

  UPDATE public.profiles
    SET xp = xp + capped_xp,
        total_xp = total_xp + capped_xp,
        level = 1 + ((total_xp + capped_xp) / 100),
        streak_days = new_streak,
        last_streak_date = today,
        gems = COALESCE(gems,0) + add_coins,
        coins_xp_milestones_claimed = earned_milestones,
        updated_at = now()
    WHERE user_id = auth.uid()
    RETURNING * INTO prof;
  INSERT INTO public.user_streaks (user_id, streak_date, xp_earned, activities_count)
    VALUES (auth.uid(), today, capped_xp, 1)
    ON CONFLICT DO NOTHING;
  RETURN prof;
END; $$;
