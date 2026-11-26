
REVOKE EXECUTE ON FUNCTION public.refill_hearts_with_gems() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.regenerate_hearts() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.lose_heart() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.award_xp(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.refill_hearts_with_gems() TO authenticated;
GRANT EXECUTE ON FUNCTION public.regenerate_hearts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.lose_heart() TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_xp(INTEGER) TO authenticated;
