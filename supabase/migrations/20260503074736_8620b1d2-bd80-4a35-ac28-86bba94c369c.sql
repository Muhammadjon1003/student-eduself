
-- 1. Cap award_xp at 200 per call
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
BEGIN
  capped_xp := GREATEST(0, LEAST(COALESCE(_xp, 0), 200));
  SELECT * INTO prof FROM public.profiles WHERE user_id = auth.uid();
  IF prof.last_streak_date = today THEN
    new_streak := prof.streak_days;
  ELSIF prof.last_streak_date = today - INTERVAL '1 day' THEN
    new_streak := prof.streak_days + 1;
  ELSE
    new_streak := 1;
  END IF;
  UPDATE public.profiles
    SET xp = xp + capped_xp,
        total_xp = total_xp + capped_xp,
        level = 1 + ((total_xp + capped_xp) / 100),
        streak_days = new_streak,
        last_streak_date = today,
        updated_at = now()
    WHERE user_id = auth.uid()
    RETURNING * INTO prof;
  INSERT INTO public.user_streaks (user_id, streak_date, xp_earned, activities_count)
    VALUES (auth.uid(), today, capped_xp, 1)
    ON CONFLICT DO NOTHING;
  RETURN prof;
END;
$function$;

-- 2. Remove user INSERT on pro_subscriptions (purchase_pro RPC handles it)
DROP POLICY IF EXISTS "Users create own subs" ON public.pro_subscriptions;

-- 3. Remove user INSERT on notifications + add safe battle-invite function
DROP POLICY IF EXISTS "Users create own notifications" ON public.notifications;

CREATE OR REPLACE FUNCTION public.send_battle_invite(_friend_id uuid, _battle_id uuid, _topic_name text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  sender_name TEXT;
BEGIN
  -- Verify caller is the challenger of this battle
  IF NOT EXISTS (
    SELECT 1 FROM public.battles
    WHERE id = _battle_id AND challenger_id = auth.uid() AND opponent_id = _friend_id
  ) THEN
    RAISE EXCEPTION 'Not authorized to invite for this battle';
  END IF;

  SELECT display_name INTO sender_name FROM public.profiles WHERE user_id = auth.uid();

  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (
    _friend_id,
    'battle_invite',
    '⚔️ Battle taklifi',
    COALESCE(sender_name, 'Do''stingiz') || ' sizni "' || COALESCE(_topic_name, 'mavzu') || '" mavzusida battle''ga taklif qildi',
    jsonb_build_object('battle_id', _battle_id, 'topic', _topic_name)
  );
END;
$function$;

-- 4. Universities: add approval gate
ALTER TABLE public.universities ADD COLUMN IF NOT EXISTS is_approved boolean NOT NULL DEFAULT false;
UPDATE public.universities SET is_approved = true WHERE is_approved = false;

DROP POLICY IF EXISTS "Universities viewable by all" ON public.universities;
CREATE POLICY "Approved universities viewable by all"
  ON public.universities FOR SELECT
  USING (is_approved = true OR has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Users can suggest universities" ON public.universities;
CREATE POLICY "Users can suggest universities"
  ON public.universities FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by AND is_approved = false);

-- 5. Lock down SECURITY DEFINER functions: revoke from anon and authenticated; grant only to authenticated where needed
REVOKE ALL ON FUNCTION public.award_xp(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.lose_heart() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.regenerate_hearts() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.refill_hearts_with_gems() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.purchase_pro(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.apply_referral(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.referral_discount(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.send_battle_invite(uuid, uuid, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.award_xp(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lose_heart() TO authenticated;
GRANT EXECUTE ON FUNCTION public.regenerate_hearts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.refill_hearts_with_gems() TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_pro(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_referral(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.referral_discount(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_battle_invite(uuid, uuid, text) TO authenticated;
