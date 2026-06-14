-- Non-members cannot SELECT from spaces due to RLS, so they can't look up
-- an invite code to join. This SECURITY DEFINER function bypasses RLS only
-- for that single lookup — callers still need a valid JWT (authenticated role).
CREATE OR REPLACE FUNCTION public.find_space_by_invite_code(p_code TEXT)
RETURNS TABLE (id UUID, name TEXT, invite_code TEXT)
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT id, name, invite_code
  FROM spaces
  WHERE UPPER(invite_code) = UPPER(p_code)
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.find_space_by_invite_code FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.find_space_by_invite_code TO authenticated;
