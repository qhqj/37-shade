export interface DatabaseRow {
  [key: string]: unknown
}

export interface QueryResult {
  rows: DatabaseRow[]
  rowsAffected?: number
}

export interface IDatabaseService {
  init(): Promise<void>
  isReady(): boolean
  execute(sql: string, params?: unknown[]): Promise<{ rowsAffected: number }>
  query(sql: string, params?: unknown[]): Promise<QueryResult>
  close(): Promise<void>
}

export interface ReadingProgressRow {
  file_id: string
  current_page: number
  total_pages: number
  reader_mode: string
  fit_mode: string
  direction: string
  updated_at: number
  last_read_at: number
}

export interface LibraryFileRow {
  id: string
  title: string
  filename: string
  file_path: string
  file_size: number
  page_count: number
  format_version: number
  requires_password: number
  cover_path: string | null
  created_at: number
  updated_at: number
  last_opened_at: number | null
}

export interface SettingsRow {
  key: string
  value: string
  updated_at: number
}
