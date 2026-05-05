import type { IDatabaseService, QueryResult } from './databaseTypes'
import { DATABASE_NAME } from './databaseSchema'
import { runMigrations } from './migrationService'
import { isNativePlatform } from '../../utils/platform'

class WebFallbackService implements IDatabaseService {
  private ready = false
  private store = new Map<string, string>()

  private storageKey = '37shade_db'

  private persist(): void {
    try {
      const data: Record<string, string> = {}
      this.store.forEach((value, key) => { data[key] = value })
      localStorage.setItem(this.storageKey, JSON.stringify(data))
    } catch {
      // localStorage full or unavailable — silently ignore
    }
  }

  private loadPersisted(): void {
    try {
      const raw = localStorage.getItem(this.storageKey)
      if (raw) {
        const data = JSON.parse(raw) as Record<string, string>
        for (const [key, value] of Object.entries(data)) {
          this.store.set(key, value)
        }
      }
    } catch {
      // corrupted data — start fresh
    }
  }

  async init(): Promise<void> {
    this.loadPersisted()
    await runMigrations(this)
    this.ready = true
  }

  isReady(): boolean {
    return this.ready
  }

  async execute(sql: string, _params?: unknown[]): Promise<{ rowsAffected: number }> {
    const upper = sql.trim().toUpperCase()
    if (upper.startsWith('CREATE') || upper.startsWith('DROP')) {
      return { rowsAffected: 0 }
    }

    const params = _params ?? []

    if (upper.includes('SCHEMA_META')) {
      this.store.set('_schema_version', String(params[0] ?? '1'))
      this.persist()
      return { rowsAffected: 1 }
    }

    if (upper.includes('SETTINGS')) {
      const key = params[0] as string | undefined
      const value = params[1] as string | undefined
      if (key !== undefined && value !== undefined) {
        this.store.set(`setting:${key}`, value)
        this.persist()
        return { rowsAffected: 1 }
      }
    }

    if (upper.includes('READING_PROGRESS')) {
      const fileId = params[0] as string | undefined
      if (!fileId) return { rowsAffected: 0 }

      if (upper.startsWith('DELETE')) {
        this.store.delete(`progress:${fileId}`)
        this.persist()
        return { rowsAffected: 1 }
      }

      const existingRaw = this.store.get(`progress:${fileId}`)
      const existing = existingRaw ? JSON.parse(existingRaw) as Record<string, unknown> : {}
      const row = upper.startsWith('UPDATE')
        ? {
            ...existing,
            last_read_at: params[0],
            updated_at: params[1],
            file_id: params[2],
          }
        : {
            file_id: params[0],
            current_page: params[1],
            total_pages: params[2],
            reader_mode: params[3],
            fit_mode: params[4],
            direction: params[5],
            updated_at: params[6],
            last_read_at: params[7],
          }
      this.store.set(`progress:${row.file_id}`, JSON.stringify(row))
      this.persist()
      return { rowsAffected: 1 }
    }

    if (upper.includes('LIBRARY_FILES')) {
      const id = params[0] as string | undefined
      if (!id) return { rowsAffected: 0 }

      if (upper.startsWith('DELETE')) {
        this.store.delete(`library:${id}`)
        this.persist()
        return { rowsAffected: 1 }
      }

      if (upper.startsWith('UPDATE')) {
        const fileId = params[2] as string | undefined
        const raw = fileId ? this.store.get(`library:${fileId}`) : null
        if (raw) {
          const row = JSON.parse(raw) as Record<string, unknown>
          row.last_opened_at = params[0]
          row.updated_at = params[1]
          this.store.set(`library:${fileId}`, JSON.stringify(row))
          this.persist()
          return { rowsAffected: 1 }
        }
        return { rowsAffected: 0 }
      }

      const row = {
        id: params[0],
        title: params[1],
        filename: params[2],
        file_path: params[3],
        file_size: params[4],
        page_count: params[5],
        format_version: params[6],
        requires_password: params[7],
        cover_path: params[8],
        created_at: params[9],
        updated_at: params[10],
        last_opened_at: params[11],
      }
      this.store.set(`library:${row.id}`, JSON.stringify(row))
      this.persist()
      return { rowsAffected: 1 }
    }

    return { rowsAffected: 0 }
  }

  async query(_sql: string, _params?: unknown[]): Promise<QueryResult> {
    const upper = _sql.trim().toUpperCase()
    if (upper.startsWith('SELECT') && _sql.includes('schema_meta')) {
      const v = this.store.get('_schema_version')
      return { rows: v ? [{ value: v }] : [] }
    }
    if (upper.startsWith('SELECT') && _sql.includes('settings')) {
      const keyIndex = _params?.[0] as string | undefined
      if (keyIndex !== undefined) {
        const val = this.store.get(`setting:${keyIndex}`)
        return val !== undefined
          ? { rows: [{ key: keyIndex, value: val, updated_at: Date.now() }] }
          : { rows: [] }
      }
      // Return all settings (for listing)
      const rows: Array<Record<string, unknown>> = []
      this.store.forEach((val, k) => {
        if (k.startsWith('setting:')) {
          rows.push({ key: k.slice(8), value: val, updated_at: Date.now() })
        }
      })
      return { rows }
    }
    if (upper.startsWith('SELECT') && _sql.includes('reading_progress')) {
      const fileId = _params?.[0] as string | undefined
      if (fileId !== undefined) {
        const raw = this.store.get(`progress:${fileId}`)
        if (raw) return { rows: [JSON.parse(raw) as Record<string, unknown>] }
        return { rows: [] }
      }
      const limit = _sql.toLowerCase().includes('limit')
        ? parseInt(/(\d+)\s*$/.exec(_sql.trim())?.[1] ?? '10', 10)
        : 10
      const entries: Array<Record<string, unknown>> = []
      this.store.forEach((val, k) => {
        if (k.startsWith('progress:')) {
          entries.push(JSON.parse(val) as Record<string, unknown>)
        }
      })
      entries.sort((a, b) => ((b.last_read_at as number) ?? 0) - ((a.last_read_at as number) ?? 0))
      return { rows: entries.slice(0, limit) }
    }
    if (upper.startsWith('SELECT') && (_sql.includes('library_files') || _sql.includes('library'))) {
      const id = _params?.[0] as string | undefined
      if (id !== undefined) {
        const raw = this.store.get(`library:${id}`)
        if (raw) return { rows: [JSON.parse(raw) as Record<string, unknown>] }
        return { rows: [] }
      }
      const entries: Array<Record<string, unknown>> = []
      this.store.forEach((val, k) => {
        if (k.startsWith('library:')) {
          entries.push(JSON.parse(val) as Record<string, unknown>)
        }
      })
      entries.sort((a, b) => ((b.updated_at as number) ?? 0) - ((a.updated_at as number) ?? 0))
      return { rows: entries }
    }
    return { rows: [] }
  }

  async close(): Promise<void> {
    this.persist()
    this.ready = false
  }
}

class CapacitorSqliteService implements IDatabaseService {
  private ready = false
  private db: any = null
  private sqliteConnection: any = null

  async init(): Promise<void> {
    try {
      const { CapacitorSQLite, SQLiteConnection } = await import('@capacitor-community/sqlite')
      this.sqliteConnection = new SQLiteConnection(CapacitorSQLite)
      this.db = await this.sqliteConnection.createConnection(DATABASE_NAME, false, 'no-encryption', 1)
      await this.db.open()
      await runMigrations(this)
      this.ready = true
    } catch (e) {
      console.error('[DB] Capacitor SQLite init failed:', e)
      throw e
    }
  }

  isReady(): boolean {
    return this.ready
  }

  async execute(sql: string, params?: unknown[]): Promise<{ rowsAffected: number }> {
    if (!this.db) throw new Error('Database not initialized')
    if (params && params.length > 0) {
      const result = await this.db.run(sql, params)
      return { rowsAffected: result.changes?.changes ?? 0 }
    }
    const result = await this.db.execute(sql)
    return { rowsAffected: result.changes?.changes ?? 0 }
  }

  async query(sql: string, params?: unknown[]): Promise<QueryResult> {
    if (!this.db) throw new Error('Database not initialized')
    if (params && params.length > 0) {
      const result = await this.db.query(sql, params)
      return { rows: (result.values ?? []).map((r: Record<string, unknown>) => ({ ...r })) }
    }
    const result = await this.db.query(sql)
    return { rows: (result.values ?? []).map((r: Record<string, unknown>) => ({ ...r })) }
  }

  async close(): Promise<void> {
    if (this.sqliteConnection && this.db) {
      await this.sqliteConnection.closeConnection(DATABASE_NAME, false)
    }
    this.ready = false
    this.db = null
  }
}

let instance: IDatabaseService | null = null

export function getDatabaseService(): IDatabaseService {
  if (!instance) {
    if (isNativePlatform()) {
      instance = new CapacitorSqliteService()
    } else {
      instance = new WebFallbackService()
    }
  }
  return instance
}

export async function initDatabase(): Promise<IDatabaseService> {
  const service = getDatabaseService()
  await service.init()
  return service
}

export function resetDatabaseInstance(): void {
  instance = null
}
