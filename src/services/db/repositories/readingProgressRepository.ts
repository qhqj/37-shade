import type { IDatabaseService, ReadingProgressRow } from '../databaseTypes'
import { getDatabaseService } from '../databaseService'
import type { ReaderMode, ReadingDirection } from '../../../types'

export interface ReadingProgress {
  fileId: string
  currentPage: number
  totalPages: number
  readerMode: ReaderMode
  fitMode: 'contain' | 'stretch'
  direction: ReadingDirection
  updatedAt: number
  lastReadAt: number
}

function rowToProgress(row: ReadingProgressRow): ReadingProgress {
  return {
    fileId: row.file_id,
    currentPage: row.current_page,
    totalPages: row.total_pages,
    readerMode: row.reader_mode as ReaderMode,
    fitMode: row.fit_mode as 'contain' | 'stretch',
    direction: row.direction as ReadingDirection,
    updatedAt: row.updated_at,
    lastReadAt: row.last_read_at,
  }
}

export function getReadingProgressRepository(db?: IDatabaseService) {
  const svc = db ?? getDatabaseService()

  async function getProgress(fileId: string): Promise<ReadingProgress | null> {
    const result = await svc.query(
      'SELECT * FROM reading_progress WHERE file_id = ?;',
      [fileId],
    )
    if (result.rows.length > 0) {
      return rowToProgress(result.rows[0] as unknown as ReadingProgressRow)
    }
    return null
  }

  async function saveProgress(progress: ReadingProgress): Promise<void> {
    await svc.execute(
      `INSERT OR REPLACE INTO reading_progress
       (file_id, current_page, total_pages, reader_mode, fit_mode, direction, updated_at, last_read_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        progress.fileId,
        progress.currentPage,
        progress.totalPages,
        progress.readerMode,
        progress.fitMode,
        progress.direction,
        progress.updatedAt,
        progress.lastReadAt,
      ],
    )
  }

  async function deleteProgress(fileId: string): Promise<void> {
    await svc.execute('DELETE FROM reading_progress WHERE file_id = ?;', [fileId])
  }

  async function listRecentProgress(limit: number = 10): Promise<ReadingProgress[]> {
    const result = await svc.query(
      'SELECT * FROM reading_progress ORDER BY last_read_at DESC LIMIT ?;',
      [limit],
    )
    return (result.rows as unknown as ReadingProgressRow[]).map(rowToProgress)
  }

  return { getProgress, saveProgress, deleteProgress, listRecentProgress }
}
