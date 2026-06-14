-- Remove head-to-head kind; tally covers the use case.
DELETE FROM scoreboards WHERE kind = 'head-to-head';

ALTER TABLE scoreboards DROP CONSTRAINT IF EXISTS scoreboards_kind_check;
ALTER TABLE scoreboards ADD CONSTRAINT scoreboards_kind_check
  CHECK (kind IN ('tally', 'monthly'));
