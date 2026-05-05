import type { IDatabaseService } from '../databaseTypes'
import { getDatabaseService } from '../databaseService'

export function getSettingsRepository(db?: IDatabaseService) {
  const svc = db ?? getDatabaseService()

  async function getSetting(key: string): Promise<string | null> {
    const result = await svc.query('SELECT value FROM settings WHERE key = ?;', [key])
    if (result.rows.length > 0) {
      return result.rows[0].value as string
    }
    return null
  }

  async function setSetting(key: string, value: string): Promise<void> {
    await svc.execute(
      'INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, ?);',
      [key, value, Date.now()],
    )
  }

  async function getJsonSetting<T>(key: string, fallback: T): Promise<T> {
    const raw = await getSetting(key)
    if (raw === null) return fallback
    try {
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  }

  async function setJsonSetting(key: string, value: unknown): Promise<void> {
    await setSetting(key, JSON.stringify(value))
  }

  return { getSetting, setSetting, getJsonSetting, setJsonSetting }
}
