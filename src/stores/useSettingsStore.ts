import { defineStore } from 'pinia'
import type { ReaderMode, ReadingDirection, ReaderSettings } from '../types'
import { DEFAULT_PRELOAD_PAGES } from '../config/appConfig'
import { getSettingsRepository } from '../services/db/repositories/settingsRepository'

const SETTING_KEYS = {
  defaultMode: 'reader_default_mode',
  defaultDirection: 'reader_default_direction',
  preloadPages: 'reader_preload_pages',
  keepScreenOn: 'reader_keep_screen_on',
} as const

export const useSettingsStore = defineStore('settings', {
  state: (): ReaderSettings => ({
    defaultMode: 'vertical-scroll' as ReaderMode,
    defaultDirection: 'ltr' as ReadingDirection,
    preloadPages: DEFAULT_PRELOAD_PAGES,
    keepScreenOn: false,
  }),

  actions: {
    async hydrate() {
      try {
        const repo = getSettingsRepository()
        const [mode, direction, preload, screenOn] = await Promise.all([
          repo.getSetting(SETTING_KEYS.defaultMode),
          repo.getSetting(SETTING_KEYS.defaultDirection),
          repo.getSetting(SETTING_KEYS.preloadPages),
          repo.getSetting(SETTING_KEYS.keepScreenOn),
        ])
        if (mode) this.defaultMode = mode as ReaderMode
        if (direction) this.defaultDirection = direction as ReadingDirection
        if (preload) this.preloadPages = Math.max(1, Math.min(10, parseInt(preload, 10) || DEFAULT_PRELOAD_PAGES))
        if (screenOn) this.keepScreenOn = screenOn === 'true'
      } catch (e) {
        console.warn('[Settings] Failed to hydrate from DB, using defaults:', e)
      }
    },

    async setDefaultMode(mode: ReaderMode) {
      this.defaultMode = mode
      try {
        await getSettingsRepository().setSetting(SETTING_KEYS.defaultMode, mode)
      } catch (e) {
        console.warn('[Settings] Failed to save defaultMode:', e)
      }
    },

    async setDefaultDirection(direction: ReadingDirection) {
      this.defaultDirection = direction
      try {
        await getSettingsRepository().setSetting(SETTING_KEYS.defaultDirection, direction)
      } catch (e) {
        console.warn('[Settings] Failed to save defaultDirection:', e)
      }
    },

    async setPreloadPages(count: number) {
      this.preloadPages = Math.max(1, Math.min(10, count))
      try {
        await getSettingsRepository().setSetting(SETTING_KEYS.preloadPages, String(this.preloadPages))
      } catch (e) {
        console.warn('[Settings] Failed to save preloadPages:', e)
      }
    },

    async setKeepScreenOn(value: boolean) {
      this.keepScreenOn = value
      try {
        await getSettingsRepository().setSetting(SETTING_KEYS.keepScreenOn, String(value))
      } catch (e) {
        console.warn('[Settings] Failed to save keepScreenOn:', e)
      }
    },
  },
})
