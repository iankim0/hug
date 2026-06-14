-- Remove the cascade-delete so the space survives after the last member leaves.
-- This allows rejoining with the same invite code.
CREATE OR REPLACE FUNCTION public.leave_my_space()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  v_user_id := (auth.jwt() ->> 'sub')::UUID;
  IF v_user_id IS NULL THEN RETURN; END IF;
  DELETE FROM members WHERE auth_user_id = v_user_id;
END;
$$;
