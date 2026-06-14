-- Initial schema for Hug
-- All tables are scoped by space_id; RLS is applied in the next migration.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Spaces ────────────────────────────────────────────────────────────────────
CREATE TABLE spaces (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Members ───────────────────────────────────────────────────────────────────
CREATE TABLE members (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id     UUID NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  auth_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  emoji        TEXT NOT NULL DEFAULT '🙂',
  color        TEXT NOT NULL DEFAULT '#8b5e3c',
  avatar_url   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (space_id, auth_user_id)
);

-- ── Room ──────────────────────────────────────────────────────────────────────
CREATE TABLE room (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id   UUID NOT NULL UNIQUE REFERENCES spaces(id) ON DELETE CASCADE,
  preset_key TEXT NOT NULL DEFAULT 'cozy_study',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Furniture ─────────────────────────────────────────────────────────────────
CREATE TABLE furniture (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id    UUID NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  slot_key    TEXT NOT NULL,
  catalog_key TEXT NOT NULL,
  variant     TEXT NOT NULL DEFAULT 'default',
  enabled     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (space_id, slot_key)
);

-- ── Checklist ─────────────────────────────────────────────────────────────────
CREATE TABLE checklist_items (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id   UUID NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  parent_id  UUID REFERENCES checklist_items(id) ON DELETE CASCADE,
  label      TEXT NOT NULL,
  is_done    BOOLEAN NOT NULL DEFAULT FALSE,
  done_by    UUID REFERENCES members(id),
  note       TEXT,
  link       TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES members(id)
);

-- ── Letterbox ─────────────────────────────────────────────────────────────────
CREATE TABLE letterbox_items (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id   UUID NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  author     UUID NOT NULL REFERENCES members(id),
  title      TEXT,
  body       TEXT,
  image_urls JSONB,  -- string[]
  link       TEXT,
  opened_by  JSONB,  -- string[] of member ids
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Books ─────────────────────────────────────────────────────────────────────
CREATE TABLE books (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id   UUID NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  author     TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'to-read'
               CHECK (status IN ('to-read', 'reading', 'done')),
  reader     UUID REFERENCES members(id),
  cover_url  TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES members(id)
);

-- ── Scoreboards ───────────────────────────────────────────────────────────────
CREATE TABLE scoreboards (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id   UUID NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  key        TEXT NOT NULL,
  title      TEXT NOT NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('tally', 'monthly', 'head-to-head')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (space_id, key)
);

CREATE TABLE scoreboard_entries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scoreboard_id UUID NOT NULL REFERENCES scoreboards(id) ON DELETE CASCADE,
  label         TEXT NOT NULL,
  value         TEXT NOT NULL DEFAULT '0',
  member_id     UUID REFERENCES members(id),
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Photos ────────────────────────────────────────────────────────────────────
CREATE TABLE photos (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id     UUID NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  caption      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by   UUID REFERENCES members(id)
);

-- ── Rituals ───────────────────────────────────────────────────────────────────
CREATE TABLE rituals (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id UUID NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  key      TEXT NOT NULL,
  title    TEXT NOT NULL,
  cadence  TEXT NOT NULL DEFAULT 'weekly',
  UNIQUE (space_id, key)
);

CREATE TABLE ritual_entries (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ritual_id  UUID NOT NULL REFERENCES rituals(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  week_of    DATE NOT NULL,
  author     UUID REFERENCES members(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
