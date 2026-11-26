-- Fix 1: Restrict profiles SELECT to own rows; expose only leaderboard fields publicly via a view

DROP POLICY IF EXISTS "Profiles viewable by authenticated" ON public.profiles;

CREATE POLICY "Users view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Public leaderboard view exposing only non-sensitive fields
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_invoker = true) AS
SELECT
  id,
  user_id,
  display_name,
  avatar_url,
  bio,
  level,
  xp,
  total_xp,
  league,
  streak_days,
  created_at
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO authenticated, anon;

-- Fix 2: Tighten realtime.messages policy - deny unknown topics by default
DROP POLICY IF EXISTS "Battle participants can receive realtime" ON realtime.messages;

CREATE POLICY "Battle participants can receive realtime"
ON realtime.messages FOR SELECT TO authenticated
USING (
  CASE
    WHEN realtime.topic() LIKE 'battle:%' THEN EXISTS (
      SELECT 1 FROM public.battles b
      WHERE b.id::text = split_part(realtime.topic(), ':', 2)
        AND (b.challenger_id = auth.uid() OR b.opponent_id = auth.uid())
    )
    ELSE false
  END
);