CREATE OR REPLACE FUNCTION public.get_leaderboard(_limit integer DEFAULT 100)
RETURNS TABLE (
  user_id uuid,
  display_name text,
  avatar_url text,
  total_xp integer,
  level integer,
  league text,
  streak_days integer,
  is_pro boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT user_id, display_name, avatar_url, total_xp, level, league, streak_days, is_pro
  FROM public.profiles
  ORDER BY total_xp DESC
  LIMIT GREATEST(1, LEAST(_limit, 500));
$$;

GRANT EXECUTE ON FUNCTION public.get_leaderboard(integer) TO authenticated, anon;