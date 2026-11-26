-- Recreate public_profiles view to expose minimal public data including is_pro,
-- and bypass RLS on profiles so leaderboard shows all users.
DROP VIEW IF EXISTS public.public_profiles;
CREATE VIEW public.public_profiles
WITH (security_invoker=off) AS
  SELECT id, user_id, display_name, avatar_url, bio, level, xp, total_xp,
         league, streak_days, is_pro, created_at
  FROM public.profiles;

GRANT SELECT ON public.public_profiles TO anon, authenticated;