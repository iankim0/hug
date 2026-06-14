-- Update join_my_space to enforce single-space membership globally, preventing
-- a user from ending up in multiple spaces (which caused maybeSingle() to
-- return null and trigger a false redirect to onboarding).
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

  -- Already in this exact space → let through
  IF EXISTS (SELECT 1 FROM members WHERE space_id = v_space_id AND auth_user_id = v_user_id) THEN
    RETURN json_build_object('space_id', v_space_id);
  END IF;

  -- In a *different* space → must leave first
  IF EXISTS (SELECT 1 FROM members WHERE auth_user_id = v_user_id) THEN
    RETURN json_build_object('error', 'already_in_space');
  END IF;

  -- Capacity check for new joins
  SELECT COUNT(*) INTO v_count FROM members WHERE space_id = v_space_id;
  IF v_count >= 2 THEN
    RETURN json_build_object('error', 'space_full');
  END IF;

  INSERT INTO members (space_id, auth_user_id, name, color)
  VALUES (v_space_id, v_user_id, p_display_name, p_color);

  RETURN json_build_object('space_id', v_space_id);
END;
$$;
