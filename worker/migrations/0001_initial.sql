CREATE TABLE IF NOT EXISTS knowledge_contents (
  id TEXT PRIMARY KEY,
  module TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('guia', 'erro')),
  title TEXT NOT NULL,
  menu_number TEXT NOT NULL DEFAULT '',
  content_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS knowledge_contents_order
  ON knowledge_contents(menu_number, title);

CREATE TABLE IF NOT EXISTS knowledge_modules (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  created_at TEXT NOT NULL
);
