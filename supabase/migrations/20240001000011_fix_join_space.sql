-- Fix: check already-member BEFORE capacity check so a user whose leave didn't
-- fully delete their row (or who is simply rejoining) is let through without
-- hitting the space_full guard.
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

  -- Already a member → let them straight through regardless of count
  IF EXISTS (SELECT 1 FROM members WHERE space_id = v_space_id AND auth_user_id = v_user_id) THEN
    RETURN json_build_object('space_id', v_space_id);
  END IF;

  -- Only block new joins when the space is at capacity
  SELECT COUNT(*) INTO v_count FROM members WHERE space_id = v_space_id;
  IF v_count >= 2 THEN
    RETURN json_build_object('error', 'space_full');
  END IF;

  INSERT INTO members (space_id, auth_user_id, name, color)
  VALUES (v_space_id, v_user_id, p_display_name, p_color);

  RETURN json_build_object('space_id', v_space_id);
END;
$$;
