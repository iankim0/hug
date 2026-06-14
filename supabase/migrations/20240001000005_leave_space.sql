-- No DELETE policy exists on members, so leaving is done via SECURITY DEFINER.
-- Cleans up the space entirely when the last member leaves.
CREATE OR REPLACE FUNCTION public.leave_my_space()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_space_id UUID;
BEGIN
  v_user_id := (auth.jwt() ->> 'sub')::UUID;
  IF v_user_id IS NULL THEN RETURN; END IF;

  SELECT space_id INTO v_space_id FROM members WHERE auth_user_id = v_user_id;
  IF v_space_id IS NULL THEN RETURN; END IF;

  DELETE FROM members WHERE auth_user_id = v_user_id;

  -- Remove the space entirely when no members remain (avoids orphaned data)
  IF NOT EXISTS (SELECT 1 FROM members WHERE space_id = v_space_id) THEN
    DELETE FROM spaces WHERE id = v_space_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.leave_my_space FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.leave_my_space TO authenticated;
