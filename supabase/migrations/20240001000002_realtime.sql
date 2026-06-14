-- Enable Supabase Realtime on tables that need live sync between partners.
ALTER PUBLICATION supabase_realtime ADD TABLE
  checklist_items,
  letterbox_items,
  furniture,
  room,
  scoreboards,
  scoreboard_entries,
  books,
  photos;
