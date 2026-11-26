
-- 1) Cancel all Pro subscriptions
UPDATE public.profiles SET is_pro = false, pro_expires_at = NULL WHERE is_pro = true OR pro_expires_at IS NOT NULL;
UPDATE public.pro_subscriptions SET expires_at = now() WHERE expires_at > now();

-- 2) Track daily Pro bonus
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS daily_pro_bonus_claimed_on DATE;

-- 3) New users get 100 coins
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE code TEXT;
BEGIN
  code := UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8));
  INSERT INTO public.profiles (user_id, display_name, referral_code, gems)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email), code, 100);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  INSERT INTO public.coin_transactions(user_id, kind, amount, balance_after, description, metadata)
    VALUES (NEW.id, 'welcome', 100, 100, 'Xush kelibsiz bonusi', '{}'::jsonb);
  RETURN NEW;
END; $function$;

-- 4) charge_feature: deduct coins per action, Pro pays 0
CREATE OR REPLACE FUNCTION public.charge_feature(_feature text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  prof public.profiles;
  cost integer;
BEGIN
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'no profile'; END IF;

  cost := CASE _feature
    WHEN 'test_start'      THEN 1
    WHEN 'mock_start'      THEN 5
    WHEN 'ai_tutor_day'    THEN 3
    WHEN 'topic_generate'  THEN 2
    WHEN 'uni_predict'     THEN 10
    WHEN 'dark_week'       THEN 1
    WHEN 'heart_refill'    THEN 1
    WHEN 'battle_start'    THEN 2
    WHEN 'game_play'       THEN 1
    WHEN 'text_analyze'    THEN 2
    WHEN 'slides_generate' THEN 3
    ELSE 0
  END;

  -- Pro users bypass charges
  IF prof.is_pro AND prof.pro_expires_at > now() THEN
    RETURN jsonb_build_object('ok', true, 'charged', 0, 'coins', prof.gems, 'pro', true);
  END IF;

  IF cost = 0 THEN
    RETURN jsonb_build_object('ok', true, 'charged', 0, 'coins', prof.gems);
  END IF;

  IF COALESCE(prof.gems, 0) < cost THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_enough_coins', 'needed', cost, 'coins', prof.gems);
  END IF;

  UPDATE public.profiles
    SET gems = gems - cost, updated_at = now()
    WHERE user_id = auth.uid()
    RETURNING * INTO prof;

  PERFORM public.log_coin_tx(auth.uid(), 'feature_' || _feature, -cost, prof.gems,
    'Funksiya: ' || _feature, jsonb_build_object('feature', _feature));

  RETURN jsonb_build_object('ok', true, 'charged', cost, 'coins', prof.gems);
END; $function$;

-- 5) Pro users: 2x XP + daily +5 coin bonus
CREATE OR REPLACE FUNCTION public.award_xp(_xp integer)
RETURNS profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  prof public.profiles;
  today DATE := CURRENT_DATE;
  new_streak INTEGER;
  capped_xp INTEGER;
  earned_milestones INTEGER;
  add_coins INTEGER := 0;
  is_pro_active BOOLEAN;
BEGIN
  capped_xp := GREATEST(0, LEAST(COALESCE(_xp, 0), 200));
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  is_pro_active := prof.is_pro AND prof.pro_expires_at > now();

  -- Pro: 2x XP
  IF is_pro_active THEN capped_xp := capped_xp * 2; END IF;

  IF prof.last_streak_date = today THEN new_streak := prof.streak_days;
  ELSIF prof.last_streak_date = today - INTERVAL '1 day' THEN new_streak := prof.streak_days + 1;
  ELSE new_streak := 1; END IF;

  earned_milestones := FLOOR((prof.total_xp + capped_xp) / 1000);
  IF earned_milestones > COALESCE(prof.coins_xp_milestones_claimed, 0) THEN
    add_coins := (earned_milestones - COALESCE(prof.coins_xp_milestones_claimed,0)) * 2;
  END IF;

  -- Pro: daily +5 coin bonus (once per day)
  IF is_pro_active AND (prof.daily_pro_bonus_claimed_on IS NULL OR prof.daily_pro_bonus_claimed_on <> today) THEN
    add_coins := add_coins + 5;
  END IF;

  UPDATE public.profiles
    SET xp = xp + capped_xp,
        total_xp = total_xp + capped_xp,
        level = 1 + ((total_xp + capped_xp) / 100),
        streak_days = new_streak,
        last_streak_date = today,
        gems = COALESCE(gems,0) + add_coins,
        coins_xp_milestones_claimed = earned_milestones,
        daily_pro_bonus_claimed_on = CASE WHEN is_pro_active THEN today ELSE prof.daily_pro_bonus_claimed_on END,
        updated_at = now()
    WHERE user_id = auth.uid()
    RETURNING * INTO prof;

  IF add_coins > 0 THEN
    PERFORM public.log_coin_tx(auth.uid(), CASE WHEN is_pro_active THEN 'pro_daily' ELSE 'earn_xp' END,
      add_coins, prof.gems,
      CASE WHEN is_pro_active THEN 'Pro kunlik bonus + XP milestone' ELSE 'XP milestone' END,
      jsonb_build_object('milestones', earned_milestones, 'pro', is_pro_active));
  END IF;

  INSERT INTO public.user_streaks (user_id, streak_date, xp_earned, activities_count)
    VALUES (auth.uid(), today, capped_xp, 1)
    ON CONFLICT DO NOTHING;
  RETURN prof;
END; $function$;
