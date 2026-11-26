-- Restrict Realtime channel subscriptions to battle participants only
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Battle participants can receive realtime" ON realtime.messages;
CREATE POLICY "Battle participants can receive realtime"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  CASE
    WHEN realtime.topic() LIKE 'battle:%' THEN EXISTS (
      SELECT 1 FROM public.battles b
      WHERE b.id::text = split_part(realtime.topic(), ':', 2)
        AND (b.challenger_id = auth.uid() OR b.opponent_id = auth.uid())
    )
    ELSE true
  END
);
