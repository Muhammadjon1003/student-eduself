
ALTER VIEW public.public_profiles SET (security_invoker = on);

-- Explicit deny for direct inserts to pro_subscriptions (only SECURITY DEFINER RPC purchase_pro may insert)
CREATE POLICY "No direct inserts to pro_subscriptions"
  ON public.pro_subscriptions
  AS RESTRICTIVE
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (false);

-- Explicit deny for updates/deletes on game_scores (scores are append-only)
CREATE POLICY "No updates to game_scores"
  ON public.game_scores
  AS RESTRICTIVE
  FOR UPDATE
  TO authenticated, anon
  USING (false)
  WITH CHECK (false);

CREATE POLICY "No deletes from game_scores"
  ON public.game_scores
  AS RESTRICTIVE
  FOR DELETE
  TO authenticated, anon
  USING (false);
