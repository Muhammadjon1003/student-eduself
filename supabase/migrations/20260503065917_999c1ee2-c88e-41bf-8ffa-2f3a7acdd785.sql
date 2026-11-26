
-- 1. QUESTIONS: lock down
DROP POLICY IF EXISTS "Users can create questions" ON public.questions;
DROP POLICY IF EXISTS "Questions viewable by authenticated" ON public.questions;
CREATE POLICY "Only admins can view questions"
  ON public.questions FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 2. USER_ROLES: prevent privilege escalation
CREATE POLICY "Only admins can insert roles"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Only admins can update roles"
  ON public.user_roles FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Only admins can delete roles"
  ON public.user_roles FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 3. PROFILES: restrict to authenticated users only
DROP POLICY IF EXISTS "Profiles viewable by all" ON public.profiles;
CREATE POLICY "Profiles viewable by authenticated"
  ON public.profiles FOR SELECT TO authenticated
  USING (true);

-- 4. BATTLES: prevent score / winner / status tampering by clients
CREATE OR REPLACE FUNCTION public.prevent_battle_tampering()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow service_role / SECURITY DEFINER callers to bypass
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Disallow direct client modification of sensitive fields
  IF NEW.challenger_score IS DISTINCT FROM OLD.challenger_score
     OR NEW.opponent_score   IS DISTINCT FROM OLD.opponent_score
     OR NEW.winner_id        IS DISTINCT FROM OLD.winner_id
     OR NEW.completed_at     IS DISTINCT FROM OLD.completed_at
     OR (NEW.status IS DISTINCT FROM OLD.status AND NEW.status = 'completed')
  THEN
    RAISE EXCEPTION 'Battle scores and outcome can only be set by the server';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS battles_prevent_tampering ON public.battles;
CREATE TRIGGER battles_prevent_tampering
  BEFORE UPDATE ON public.battles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_battle_tampering();
