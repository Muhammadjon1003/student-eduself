
-- Coin transactions ledger
CREATE TABLE IF NOT EXISTS public.coin_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL, -- 'earn_xp', 'weekly_bonus', 'referral', 'purchase', 'refund', 'refill_hearts', 'pro_purchase'
  amount integer NOT NULL, -- positive = added, negative = spent
  balance_after integer NOT NULL,
  description text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.coin_transactions TO authenticated;
GRANT ALL ON public.coin_transactions TO service_role;

ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users read own coin tx" ON public.coin_transactions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS coin_tx_user_created_idx ON public.coin_transactions (user_id, created_at DESC);

-- Helper to log
CREATE OR REPLACE FUNCTION public.log_coin_tx(_user_id uuid, _kind text, _amount integer, _balance_after integer, _description text, _meta jsonb DEFAULT '{}'::jsonb)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.coin_transactions(user_id, kind, amount, balance_after, description, metadata)
  VALUES (_user_id, _kind, _amount, _balance_after, _description, _meta);
$$;

-- Update award_xp to log coin earns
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

  IF add_coins > 0 THEN
    PERFORM public.log_coin_tx(auth.uid(), 'earn_xp', add_coins, prof.gems,
      'XP milestone (' || (earned_milestones * 1000) || ' XP)', jsonb_build_object('milestones', earned_milestones));
  END IF;

  INSERT INTO public.user_streaks (user_id, streak_date, xp_earned, activities_count)
    VALUES (auth.uid(), today, capped_xp, 1)
    ON CONFLICT DO NOTHING;
  RETURN prof;
END; $function$;

-- Purchase entitlement: log spend
CREATE OR REPLACE FUNCTION public.purchase_entitlement(_kind text, _cost integer, _duration_hours integer DEFAULT NULL::integer, _uses integer DEFAULT NULL::integer, _metadata jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  PERFORM public.log_coin_tx(auth.uid(), 'purchase', -_cost, prof.gems,
    'Sotib olindi: ' || _kind, jsonb_build_object('kind', _kind, 'duration_hours', _duration_hours, 'uses', _uses));

  RETURN jsonb_build_object('ok', true, 'coins', prof.gems,
    'entitlement', row_to_json(ent));
END; $function$;

-- Refill hearts logging
CREATE OR REPLACE FUNCTION public.refill_hearts_with_coin()
 RETURNS profiles
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  PERFORM public.log_coin_tx(auth.uid(), 'refill_hearts', -1, prof.gems, 'Jonlar to''ldirildi', '{}'::jsonb);
  RETURN prof;
END; $function$;

-- Weekly bonus logging
CREATE OR REPLACE FUNCTION public.claim_weekly_bonus()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  PERFORM public.log_coin_tx(auth.uid(), 'weekly_bonus', 1, prof.gems, 'Haftalik bonus', '{}'::jsonb);
  RETURN jsonb_build_object('ok', true, 'coins', prof.gems);
END; $function$;

-- Apply referral logging (referrer + referred)
CREATE OR REPLACE FUNCTION public.apply_referral(_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE referrer public.profiles; me public.profiles;
BEGIN
  SELECT * INTO me FROM public.profiles WHERE user_id = auth.uid();
  IF me.referred_by IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'already_referred'); END IF;
  SELECT * INTO referrer FROM public.profiles WHERE referral_code = UPPER(_code);
  IF NOT FOUND OR referrer.user_id = auth.uid() THEN RETURN jsonb_build_object('ok', false, 'error', 'invalid_code'); END IF;
  UPDATE public.profiles SET referred_by = referrer.user_id, gems = gems + 50 WHERE user_id = auth.uid() RETURNING * INTO me;
  PERFORM public.log_coin_tx(auth.uid(), 'referral', 50, me.gems, 'Referral bonusi (sizga)', jsonb_build_object('referrer', referrer.user_id));
  UPDATE public.profiles SET referrals_count = referrals_count + 1, gems = gems + 100 WHERE user_id = referrer.user_id RETURNING * INTO referrer;
  PERFORM public.log_coin_tx(referrer.user_id, 'referral', 100, referrer.gems, 'Do''st taklif qildingiz', jsonb_build_object('invitee', auth.uid()));
  RETURN jsonb_build_object('ok', true, 'referrer_name', referrer.display_name);
END; $function$;

-- Pro purchase logging
CREATE OR REPLACE FUNCTION public.purchase_pro(_months integer DEFAULT 1)
 RETURNS pro_subscriptions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE base_price INTEGER := 49000; disc INTEGER; me public.profiles; sub public.pro_subscriptions; final_price INTEGER;
BEGIN
  SELECT * INTO me FROM public.profiles WHERE user_id = auth.uid();
  disc := LEAST(70, COALESCE(me.referrals_count, 0) * 10);
  final_price := (base_price * _months) * (100 - disc) / 100;
  INSERT INTO public.pro_subscriptions (user_id, price_uzs, discount_percent, referral_count_at_purchase, expires_at)
    VALUES (auth.uid(), final_price, disc, me.referrals_count, now() + (_months || ' months')::interval)
    RETURNING * INTO sub;
  UPDATE public.profiles SET is_pro = true, pro_expires_at = sub.expires_at WHERE user_id = auth.uid() RETURNING * INTO me;
  PERFORM public.log_coin_tx(auth.uid(), 'pro_purchase', 0, me.gems,
    'Pro obuna (' || _months || ' oy)', jsonb_build_object('months', _months, 'price_uzs', final_price, 'discount', disc));
  RETURN sub;
END; $function$;
