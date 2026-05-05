import { initDatabase } from '../services/db/databaseService'
import { ensureAppDirectories } from '../services/files/appFileService'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useLibraryStore } from '../stores/useLibraryStore'

export interface BootstrapResult {
  success: boolean
  error?: string
}

export async function bootstrapApp(): Promise<BootstrapResult> {
  // Step 1: Initialize database
  try {
    await initDatabase()
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.warn('[Bootstrap] DB init failed, app will run without persistence:', msg)
    // Non-fatal — app can still run with mock data
  }

  // Step 2: Create app file directories (best-effort)
  try {
    await ensureAppDirectories()
  } catch (e) {
    console.warn('[Bootstrap] File directory setup failed:', e)
  }

  // Step 3: Hydrate stores
  try {
    const settings = useSettingsStore()
    await settings.hydrate()
  } catch (e) {
    console.warn('[Bootstrap] Settings hydrate failed:', e)
  }

  try {
    const library = useLibraryStore()
    await library.hydrate()
  } catch (e) {
    console.warn('[Bootstrap] Library hydrate failed, loading mock:', e)
    const library = useLibraryStore()
    if (!library.loaded) {
      library.loadMockLibrary()
    }
  }

  return { success: true }
}
