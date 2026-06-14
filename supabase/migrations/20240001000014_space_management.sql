-- Track who created each space so only the creator can delete it.
ALTER TABLE spaces ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

-- Backfill: set created_by = oldest member per space (that member created it).
UPDATE spaces s
SET created_by = (
  SELECT auth_user_id
  FROM members
  WHERE space_id = s.id
  ORDER BY created_at ASC
  LIMIT 1
)
WHERE created_by IS NULL;

-- Update create_my_space to populate created_by.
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

  INSERT INTO spaces (name, invite_code, created_by)
  VALUES (p_space_name, v_invite_code, v_user_id)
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

-- delete_my_space: only the creator can call this. Deletes the space and all its
-- data (CASCADE handles members, checklist, letterbox, scoreboards, etc.).
CREATE OR REPLACE FUNCTION public.delete_my_space()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id  UUID;
  v_space_id UUID;
BEGIN
  v_user_id := (auth.jwt() ->> 'sub')::UUID;
  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'not_authenticated');
  END IF;

  -- Only the creator of the space may delete it
  SELECT id INTO v_space_id
  FROM spaces
  WHERE created_by = v_user_id
  LIMIT 1;

  IF v_space_id IS NULL THEN
    RETURN json_build_object('error', 'not_creator');
  END IF;

  DELETE FROM spaces WHERE id = v_space_id;

  RETURN json_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_space FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_my_space TO authenticated;
