
DROP POLICY "System creates notifications" ON public.notifications;
CREATE POLICY "Users create own notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
