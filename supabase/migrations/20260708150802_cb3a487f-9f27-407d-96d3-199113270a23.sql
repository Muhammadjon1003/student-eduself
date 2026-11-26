
CREATE OR REPLACE FUNCTION public.view_user_details(_target uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  viewer public.profiles;
  target public.profiles;
  cost integer := 5;
  activities jsonb;
BEGIN
  SELECT * INTO viewer FROM public.profiles WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'no profile'; END IF;
  SELECT * INTO target FROM public.profiles WHERE user_id = _target;
  IF NOT FOUND THEN RAISE EXCEPTION 'target not found'; END IF;

  IF _target <> auth.uid() AND NOT (viewer.is_pro AND viewer.pro_expires_at > now()) THEN
    IF COALESCE(viewer.gems,0) < cost THEN
      RETURN jsonb_build_object('ok', false, 'error', 'not_enough_coins', 'needed', cost, 'coins', viewer.gems);
    END IF;
    UPDATE public.profiles SET gems = gems - cost, updated_at = now()
      WHERE user_id = auth.uid() RETURNING * INTO viewer;
    PERFORM public.log_coin_tx(auth.uid(), 'view_profile', -cost, viewer.gems,
      'Foydalanuvchi profilini ko''rish', jsonb_build_object('target', _target));
  END IF;

  SELECT COALESCE(jsonb_agg(x.a ORDER BY x.ord DESC), '[]'::jsonb) INTO activities FROM (
    SELECT jsonb_build_object(
      'kind','test',
      'title', COALESCE(s.name,'Test'),
      'score', ts.score,
      'created_at', ts.created_at
    ) AS a, ts.created_at AS ord
    FROM public.test_sessions ts
    LEFT JOIN public.subjects s ON s.id = ts.subject_id
    WHERE ts.user_id = _target AND ts.completed_at IS NOT NULL
    ORDER BY ts.created_at DESC
    LIMIT 5
  ) x;

  RETURN jsonb_build_object(
    'ok', true,
    'coins', viewer.gems,
    'profile', jsonb_build_object(
      'user_id', target.user_id,
      'display_name', target.display_name,
      'avatar_url', target.avatar_url,
      'bio', target.bio,
      'level', target.level,
      'xp', target.xp,
      'total_xp', target.total_xp,
      'gems', target.gems,
      'is_pro', target.is_pro,
      'pro_expires_at', target.pro_expires_at,
      'league', target.league,
      'streak_days', target.streak_days,
      'last_streak_date', target.last_streak_date,
      'updated_at', target.updated_at
    ),
    'activities', COALESCE(activities, '[]'::jsonb)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.view_user_details(uuid) TO authenticated;
