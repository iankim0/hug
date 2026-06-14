-- create_my_space and join_my_space run as SECURITY DEFINER so the INSERTs
-- bypass RLS entirely. GRANT EXECUTE TO authenticated means PostgREST will
-- reject the call with 403 if no valid user JWT is present — which is a
-- cleaner auth boundary than relying on auth.uid() inside RLS policies.

CREATE OR REPLACE FUNCTION public.create_my_space(
  p_space_name   TEXT,
  p_display_name TEXT,
  p_color        TEXT DEFAULT '#8b5e3c'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id    UUID;
  v_space_id   UUID;
  v_invite_code TEXT;
BEGIN
  v_user_id := (auth.jwt() ->> 'sub')::UUID;
  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'not_authenticated');
  END IF;

  IF EXISTS (SELECT 1 FROM members WHERE auth_user_id = v_user_id) THEN
    RETURN json_build_object('error', 'already_in_space');
  END IF;

  v_invite_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO spaces (name, invite_code)
  VALUES (p_space_name, v_invite_code)
  RETURNING id INTO v_space_id;

  INSERT INTO members (space_id, auth_user_id, name, color)
  VALUES (v_space_id, v_user_id, p_display_name, p_color);

  INSERT INTO room (space_id, preset_key)
  VALUES (v_space_id, 'cozy_study');

  RETURN json_build_object('space_id', v_space_id, 'invite_code', v_invite_code);
END;
$$;

REVOKE ALL ON FUNCTION public.create_my_space FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_my_space TO authenticated;


CREATE OR REPLACE FUNCTION public.join_my_space(
  p_invite_code  TEXT,
  p_display_name TEXT,
  p_color        TEXT DEFAULT '#4a7c59'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id    UUID;
  v_space_id   UUID;
  v_count      INT;
BEGIN
  v_user_id := (auth.jwt() ->> 'sub')::UUID;
  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'not_authenticated');
  END IF;

  SELECT id INTO v_space_id
  FROM spaces
  WHERE UPPER(invite_code) = UPPER(p_invite_code)
  LIMIT 1;

  IF v_space_id IS NULL THEN
    RETURN json_build_object('error', 'invalid_code');
  END IF;

  SELECT COUNT(*) INTO v_count FROM members WHERE space_id = v_space_id;
  IF v_count >= 2 THEN
    RETURN json_build_object('error', 'space_full');
  END IF;

  IF EXISTS (SELECT 1 FROM members WHERE space_id = v_space_id AND auth_user_id = v_user_id) THEN
    RETURN json_build_object('space_id', v_space_id);
  END IF;

  INSERT INTO members (space_id, auth_user_id, name, color)
  VALUES (v_space_id, v_user_id, p_display_name, p_color);

  RETURN json_build_object('space_id', v_space_id);
END;
$$;

REVOKE ALL ON FUNCTION public.join_my_space FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_my_space TO authenticated;
