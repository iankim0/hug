-- Fix all FK constraints that reference members(id) so member rows can be safely
-- deleted without hitting FK violations. Nullable references → SET NULL.
-- letterbox.author is NOT NULL (a letter must have an author) → SET NULL + drop NOT NULL.

ALTER TABLE checklist_items
  DROP CONSTRAINT IF EXISTS checklist_items_done_by_fkey,
  DROP CONSTRAINT IF EXISTS checklist_items_created_by_fkey;
ALTER TABLE checklist_items
  ADD CONSTRAINT checklist_items_done_by_fkey
    FOREIGN KEY (done_by) REFERENCES members(id) ON DELETE SET NULL,
  ADD CONSTRAINT checklist_items_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES members(id) ON DELETE SET NULL;

ALTER TABLE letterbox_items DROP CONSTRAINT IF EXISTS letterbox_items_author_fkey;
ALTER TABLE letterbox_items ALTER COLUMN author DROP NOT NULL;
ALTER TABLE letterbox_items
  ADD CONSTRAINT letterbox_items_author_fkey
    FOREIGN KEY (author) REFERENCES members(id) ON DELETE SET NULL;

ALTER TABLE books
  DROP CONSTRAINT IF EXISTS books_reader_fkey,
  DROP CONSTRAINT IF EXISTS books_created_by_fkey;
ALTER TABLE books
  ADD CONSTRAINT books_reader_fkey
    FOREIGN KEY (reader) REFERENCES members(id) ON DELETE SET NULL,
  ADD CONSTRAINT books_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES members(id) ON DELETE SET NULL;

ALTER TABLE scoreboard_entries DROP CONSTRAINT IF EXISTS scoreboard_entries_member_id_fkey;
ALTER TABLE scoreboard_entries
  ADD CONSTRAINT scoreboard_entries_member_id_fkey
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE SET NULL;

ALTER TABLE photos DROP CONSTRAINT IF EXISTS photos_created_by_fkey;
ALTER TABLE photos
  ADD CONSTRAINT photos_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES members(id) ON DELETE SET NULL;

ALTER TABLE ritual_entries DROP CONSTRAINT IF EXISTS ritual_entries_author_fkey;
ALTER TABLE ritual_entries
  ADD CONSTRAINT ritual_entries_author_fkey
    FOREIGN KEY (author) REFERENCES members(id) ON DELETE SET NULL;

-- Now safe to clean up duplicate member rows (user in >1 space).
-- Keep the row whose space still has the invite code in localStorage (the one the
-- user most recently joined). Heuristic: keep the newest row per user.
DELETE FROM members
WHERE id NOT IN (
  SELECT DISTINCT ON (auth_user_id) id
  FROM members
  ORDER BY auth_user_id, created_at DESC
);

-- Update join_my_space to auto-leave any previous space before joining a new one.
-- This replaces the already_in_space error with transparent cleanup.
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
  v_user_id  UUID;
  v_space_id UUID;
  v_count    INT;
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

  -- Auto-leave any previous space (all member FKs now ON DELETE SET NULL so this is safe)
  DELETE FROM members WHERE auth_user_id = v_user_id;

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
