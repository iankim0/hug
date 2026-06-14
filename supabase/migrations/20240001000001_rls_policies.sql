-- RLS policies for all tables.
-- Every table is scoped by space_id via the is_space_member() helper.

-- ── Helper function ───────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION is_space_member(sid UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM members
    WHERE space_id = sid AND auth_user_id = auth.uid()
  );
$$;

-- ── Enable RLS ────────────────────────────────────────────────────────────────
ALTER TABLE spaces           ENABLE ROW LEVEL SECURITY;
ALTER TABLE members          ENABLE ROW LEVEL SECURITY;
ALTER TABLE room             ENABLE ROW LEVEL SECURITY;
ALTER TABLE furniture        ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklist_items  ENABLE ROW LEVEL SECURITY;
ALTER TABLE letterbox_items  ENABLE ROW LEVEL SECURITY;
ALTER TABLE books             ENABLE ROW LEVEL SECURITY;
ALTER TABLE scoreboards       ENABLE ROW LEVEL SECURITY;
ALTER TABLE scoreboard_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos            ENABLE ROW LEVEL SECURITY;
ALTER TABLE rituals           ENABLE ROW LEVEL SECURITY;
ALTER TABLE ritual_entries    ENABLE ROW LEVEL SECURITY;

-- ── spaces ────────────────────────────────────────────────────────────────────
-- Any authenticated user can create a space; only members can read/update theirs.
CREATE POLICY "spaces_insert" ON spaces FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "spaces_select" ON spaces FOR SELECT
  USING (is_space_member(id));

CREATE POLICY "spaces_update" ON spaces FOR UPDATE
  USING (is_space_member(id));

-- ── members ───────────────────────────────────────────────────────────────────
-- Users can read members in their space; insert and update only their own row.
CREATE POLICY "members_select" ON members FOR SELECT
  USING (is_space_member(space_id));

CREATE POLICY "members_insert" ON members FOR INSERT
  WITH CHECK (auth_user_id = auth.uid());

CREATE POLICY "members_update" ON members FOR UPDATE
  USING (auth_user_id = auth.uid());

-- ── room ──────────────────────────────────────────────────────────────────────
CREATE POLICY "room_select" ON room FOR SELECT USING (is_space_member(space_id));
CREATE POLICY "room_insert" ON room FOR INSERT WITH CHECK (is_space_member(space_id));
CREATE POLICY "room_update" ON room FOR UPDATE USING (is_space_member(space_id));

-- ── furniture ─────────────────────────────────────────────────────────────────
CREATE POLICY "furniture_all" ON furniture
  USING (is_space_member(space_id))
  WITH CHECK (is_space_member(space_id));

-- ── checklist_items ───────────────────────────────────────────────────────────
CREATE POLICY "checklist_items_all" ON checklist_items
  USING (is_space_member(space_id))
  WITH CHECK (is_space_member(space_id));

-- ── letterbox_items ───────────────────────────────────────────────────────────
CREATE POLICY "letterbox_items_all" ON letterbox_items
  USING (is_space_member(space_id))
  WITH CHECK (is_space_member(space_id));

-- ── books ─────────────────────────────────────────────────────────────────────
CREATE POLICY "books_all" ON books
  USING (is_space_member(space_id))
  WITH CHECK (is_space_member(space_id));

-- ── scoreboards ───────────────────────────────────────────────────────────────
CREATE POLICY "scoreboards_all" ON scoreboards
  USING (is_space_member(space_id))
  WITH CHECK (is_space_member(space_id));

-- scoreboard_entries: join through scoreboards to check space membership
CREATE POLICY "scoreboard_entries_select" ON scoreboard_entries FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM scoreboards s WHERE s.id = scoreboard_id AND is_space_member(s.space_id)
  ));

CREATE POLICY "scoreboard_entries_insert" ON scoreboard_entries FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM scoreboards s WHERE s.id = scoreboard_id AND is_space_member(s.space_id)
  ));

CREATE POLICY "scoreboard_entries_update" ON scoreboard_entries FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM scoreboards s WHERE s.id = scoreboard_id AND is_space_member(s.space_id)
  ));

CREATE POLICY "scoreboard_entries_delete" ON scoreboard_entries FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM scoreboards s WHERE s.id = scoreboard_id AND is_space_member(s.space_id)
  ));

-- ── photos ────────────────────────────────────────────────────────────────────
CREATE POLICY "photos_all" ON photos
  USING (is_space_member(space_id))
  WITH CHECK (is_space_member(space_id));

-- ── rituals ───────────────────────────────────────────────────────────────────
CREATE POLICY "rituals_all" ON rituals
  USING (is_space_member(space_id))
  WITH CHECK (is_space_member(space_id));

-- ritual_entries: join through rituals to check space membership
CREATE POLICY "ritual_entries_select" ON ritual_entries FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM rituals r WHERE r.id = ritual_id AND is_space_member(r.space_id)
  ));

CREATE POLICY "ritual_entries_insert" ON ritual_entries FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM rituals r WHERE r.id = ritual_id AND is_space_member(r.space_id)
  ));

CREATE POLICY "ritual_entries_update" ON ritual_entries FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM rituals r WHERE r.id = ritual_id AND is_space_member(r.space_id)
  ));

CREATE POLICY "ritual_entries_delete" ON ritual_entries FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM rituals r WHERE r.id = ritual_id AND is_space_member(r.space_id)
  ));
