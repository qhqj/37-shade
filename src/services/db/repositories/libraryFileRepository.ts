import type { IDatabaseService, LibraryFileRow } from '../databaseTypes'
import { getDatabaseService } from '../databaseService'

export interface LibraryFile {
  id: string
  title: string
  filename: string
  filePath: string
  fileSize: number
  pageCount: number
  formatVersion: number
  requiresPassword: boolean
  coverPath: string | null
  createdAt: number
  updatedAt: number
  lastOpenedAt: number | null
}

function rowToFile(row: LibraryFileRow): LibraryFile {
  return {
    id: row.id,
    title: row.title,
    filename: row.filename,
    filePath: row.file_path,
    fileSize: row.file_size,
    pageCount: row.page_count,
    formatVersion: row.format_version,
    requiresPassword: row.requires_password === 1,
    coverPath: row.cover_path,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastOpenedAt: row.last_opened_at,
  }
}

function fileToRow(file: Partial<LibraryFile> & { id: string }): Omit<LibraryFileRow, 'cover_path' | 'last_opened_at'> & { cover_path: string | null; last_opened_at: number | null } {
  return {
    id: file.id,
    title: file.title ?? '',
    filename: file.filename ?? '',
    file_path: file.filePath ?? '',
    file_size: file.fileSize ?? 0,
    page_count: file.pageCount ?? 0,
    format_version: file.formatVersion ?? 1,
    requires_password: file.requiresPassword ? 1 : 0,
    cover_path: file.coverPath ?? null,
    created_at: file.createdAt ?? Date.now(),
    updated_at: file.updatedAt ?? Date.now(),
    last_opened_at: file.lastOpenedAt ?? null,
  }
}

export function getLibraryFileRepository(db?: IDatabaseService) {
  const svc = db ?? getDatabaseService()

  async function listFiles(): Promise<LibraryFile[]> {
    const result = await svc.query('SELECT * FROM library_files ORDER BY updated_at DESC;')
    return (result.rows as unknown as LibraryFileRow[]).map(rowToFile)
  }

  async function getFileById(id: string): Promise<LibraryFile | null> {
    const result = await svc.query('SELECT * FROM library_files WHERE id = ?;', [id])
    if (result.rows.length > 0) {
      return rowToFile(result.rows[0] as unknown as LibraryFileRow)
    }
    return null
  }

  async function upsertFile(file: Partial<LibraryFile> & { id: string }): Promise<void> {
    const row = fileToRow(file)
    const existing = file.updatedAt ? null : await getFileById(file.id)
    const now = Date.now()
    await svc.execute(
      `INSERT OR REPLACE INTO library_files
       (id, title, filename, file_path, file_size, page_count, format_version,
        requires_password, cover_path, created_at, updated_at, last_opened_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        row.id,
        row.title,
        row.filename,
        row.file_path,
        row.file_size,
        row.page_count,
        row.format_version,
        row.requires_password,
        row.cover_path,
        existing?.createdAt ?? now,
        now,
        row.last_opened_at,
      ],
    )
  }

  async function deleteFile(id: string): Promise<void> {
    await svc.execute('DELETE FROM library_files WHERE id = ?;', [id])
  }

  async function updateLastOpened(fileId: string): Promise<void> {
    await svc.execute(
      'UPDATE library_files SET last_opened_at = ?, updated_at = ? WHERE id = ?;',
      [Date.now(), Date.now(), fileId],
    )
  }

  return { listFiles, getFileById, upsertFile, deleteFile, updateLastOpened }
}
