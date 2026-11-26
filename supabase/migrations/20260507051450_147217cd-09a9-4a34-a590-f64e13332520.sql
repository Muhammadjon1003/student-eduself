
-- Subject placement results
CREATE TABLE public.subject_placements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  subject_id UUID NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  score NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, subject_id)
);
ALTER TABLE public.subject_placements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own placements" ON public.subject_placements FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own placements" ON public.subject_placements FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own placements" ON public.subject_placements FOR UPDATE USING (auth.uid() = user_id);

-- Dynamic daily quests derived from real activity
CREATE OR REPLACE FUNCTION public.get_daily_quests()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  tests_done INT;
  subjects_done INT;
  minutes_spent INT;
BEGIN
  IF uid IS NULL THEN RETURN '[]'::jsonb; END IF;

  SELECT COUNT(*) INTO tests_done FROM public.test_sessions
    WHERE user_id = uid AND completed_at::date = CURRENT_DATE;

  SELECT COUNT(DISTINCT subject_id) INTO subjects_done FROM public.test_sessions
    WHERE user_id = uid AND completed_at::date = CURRENT_DATE AND subject_id IS NOT NULL;

  SELECT COALESCE(SUM(time_spent_seconds), 0) / 60 INTO minutes_spent FROM public.test_sessions
    WHERE user_id = uid AND completed_at::date = CURRENT_DATE;

  RETURN jsonb_build_array(
    jsonb_build_object('id','tests','title','3 ta test ishlash','progress',LEAST(tests_done,3),'total',3,'xp',50,'done',tests_done>=3),
    jsonb_build_object('id','subject','title','1 ta fan o''rganish','progress',LEAST(subjects_done,1),'total',1,'xp',30,'done',subjects_done>=1),
    jsonb_build_object('id','minutes','title','5 daqiqa o''qish','progress',LEAST(minutes_spent,5),'total',5,'xp',20,'done',minutes_spent>=5)
  );
END; $$;
