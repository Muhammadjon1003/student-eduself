-- Question bank table to cache AI-generated questions and reuse them across mock/practice attempts
CREATE TABLE IF NOT EXISTS public.question_bank (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key text NOT NULL,
  subject text NOT NULL,
  topic text,
  style text,
  language text NOT NULL DEFAULT 'uz',
  difficulty integer NOT NULL DEFAULT 1,
  mcq_only boolean NOT NULL DEFAULT false,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_question_bank_cache_key
  ON public.question_bank (cache_key, created_at DESC);

ALTER TABLE public.question_bank ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read cached questions; writes are performed by Edge Functions via service role.
CREATE POLICY "Authenticated users can read question_bank"
  ON public.question_bank
  FOR SELECT
  TO authenticated
  USING (true);
