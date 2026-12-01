/**
 * Canonical schema. Applied on first run and on every start (idempotent).
 *
 * Duplicate policy: `content` carries a UNIQUE index. Saving content that
 * already exists does not create a second row — the existing row is promoted
 * (created_at refreshed) so it jumps back to the top of the list. Predictable,
 * no growth from repeated saves, and the list stays a true "most recent" order.
 */
export const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS snippets (
  id           TEXT PRIMARY KEY,
  content      TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  last_used_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_snippets_content ON snippets(content);
CREATE INDEX IF NOT EXISTS idx_snippets_created_at ON snippets(created_at DESC);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER NOT NULL
);
`;

export const SCHEMA_VERSION = 1;
