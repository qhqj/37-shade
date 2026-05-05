export const DATABASE_NAME = '37_shade.db'
export const SCHEMA_VERSION = 1

export const CREATE_SCHEMA_META = `
  CREATE TABLE IF NOT EXISTS schema_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`

export const CREATE_SETTINGS_TABLE = `
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
`

export const CREATE_READING_PROGRESS_TABLE = `
  CREATE TABLE IF NOT EXISTS reading_progress (
    file_id TEXT PRIMARY KEY,
    current_page INTEGER NOT NULL,
    total_pages INTEGER NOT NULL,
    reader_mode TEXT NOT NULL,
    fit_mode TEXT NOT NULL,
    direction TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    last_read_at INTEGER NOT NULL
  );
`

export const CREATE_LIBRARY_FILES_TABLE = `
  CREATE TABLE IF NOT EXISTS library_files (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    filename TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    page_count INTEGER NOT NULL,
    format_version INTEGER NOT NULL,
    requires_password INTEGER NOT NULL,
    cover_path TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    last_opened_at INTEGER
  );
`

export const SCHEMA_STATEMENTS_V1: string[] = [
  CREATE_SCHEMA_META,
  CREATE_SETTINGS_TABLE,
  CREATE_READING_PROGRESS_TABLE,
  CREATE_LIBRARY_FILES_TABLE,
]

export const INSERT_SCHEMA_VERSION = `
  INSERT OR REPLACE INTO schema_meta (key, value)
  VALUES ('schema_version', ?);
`

export const QUERY_SCHEMA_VERSION = `
  SELECT value FROM schema_meta WHERE key = 'schema_version';
`
