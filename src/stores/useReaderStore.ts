import { defineStore } from 'pinia'
import type { ReaderMode, ReadingDirection, FitMode } from '../types'
import { useSettingsStore } from './useSettingsStore'
import { validatePage } from '../services/reader/readerService'
import { getMockPageCount } from '../services/nekos/nekosMockService'
import { getReadingProgressRepository } from '../services/db/repositories/readingProgressRepository'

let saveTimer: ReturnType<typeof setTimeout> | null = null

function scheduleSave(
  fileId: string,
  currentPage: number,
  totalPages: number,
  mode: ReaderMode,
  fitMode: FitMode,
  direction: ReadingDirection,
) {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(async () => {
    try {
      await getReadingProgressRepository().saveProgress({
        fileId,
        currentPage,
        totalPages,
        readerMode: mode,
        fitMode,
        direction,
        updatedAt: Date.now(),
        lastReadAt: Date.now(),
      })
    } catch (e) {
      console.warn('[Reader] Failed to save progress:', e)
    }
    saveTimer = null
  }, 500)
}

async function flushSave(
  fileId: string,
  currentPage: number,
  totalPages: number,
  mode: ReaderMode,
  fitMode: FitMode,
  direction: ReadingDirection,
) {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  try {
    await getReadingProgressRepository().saveProgress({
      fileId,
      currentPage,
      totalPages,
      readerMode: mode,
      fitMode,
      direction,
      updatedAt: Date.now(),
      lastReadAt: Date.now(),
    })
  } catch (e) {
    console.warn('[Reader] Failed to flush progress:', e)
  }
}

export const useReaderStore = defineStore('reader', {
  state: () => ({
    fileId: '',
    currentPage: 1,
    totalPages: 0,
    mode: 'single-page' as ReaderMode,
    fitMode: 'contain' as FitMode,
    direction: 'ltr' as ReadingDirection,
    toolbarVisible: true,
    isFullscreen: false,
    fullscreenToolbarVisible: true,
  }),

  getters: {
    isFirstPage: (state) => state.currentPage <= 1,
    isLastPage: (state) => state.currentPage >= state.totalPages,
    progress: (state) =>
      state.totalPages > 0 ? state.currentPage / state.totalPages : 0,
  },

  actions: {
    async openFile(fileId: string) {
      const settings = useSettingsStore()
      this.fileId = fileId
      this.currentPage = 1
      this.totalPages = getMockPageCount(fileId)
      this.mode = settings.defaultMode
      this.fitMode = 'contain'
      this.direction = settings.defaultDirection
      this.toolbarVisible = true
      this.isFullscreen = false
      this.fullscreenToolbarVisible = true

      try {
        const saved = await getReadingProgressRepository().getProgress(fileId)
        if (saved) {
          this.currentPage = validatePage(saved.currentPage, this.totalPages)
          this.mode = saved.readerMode
          this.fitMode = saved.fitMode
          this.direction = saved.direction
        }
      } catch (e) {
        console.warn('[Reader] Failed to load progress:', e)
      }
    },

    /** Call after real .nekos manifest is loaded to set actual page count and reload progress */
    async setRealFileInfo(totalPages: number) {
      this.totalPages = totalPages

      try {
        const saved = await getReadingProgressRepository().getProgress(this.fileId)
        if (saved) {
          this.currentPage = validatePage(saved.currentPage, this.totalPages)
          this.mode = saved.readerMode
          this.fitMode = saved.fitMode
          this.direction = saved.direction
        }
      } catch (e) {
        console.warn('[Reader] Failed to load progress for real file:', e)
      }
    },

    nextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage = validatePage(
          this.currentPage + 1,
          this.totalPages,
        )
        scheduleSave(
          this.fileId,
          this.currentPage,
          this.totalPages,
          this.mode,
          this.fitMode,
          this.direction,
        )
      }
    },

    prevPage() {
      if (this.currentPage > 1) {
        this.currentPage = validatePage(
          this.currentPage - 1,
          this.totalPages,
        )
        scheduleSave(
          this.fileId,
          this.currentPage,
          this.totalPages,
          this.mode,
          this.fitMode,
          this.direction,
        )
      }
    },

    goToPage(page: number) {
      this.currentPage = validatePage(page, this.totalPages)
      scheduleSave(
        this.fileId,
        this.currentPage,
        this.totalPages,
        this.mode,
        this.fitMode,
        this.direction,
      )
    },

    toggleToolbar() {
      this.toolbarVisible = !this.toolbarVisible
    },

    setMode(mode: ReaderMode) {
      this.mode = mode
    },

    setDirection(direction: ReadingDirection) {
      this.direction = direction
    },

    setFitMode(mode: FitMode) {
      this.fitMode = mode
    },

    enterFullscreen() {
      this.isFullscreen = true
      this.fullscreenToolbarVisible = true
    },

    exitFullscreen() {
      this.isFullscreen = false
      this.fullscreenToolbarVisible = true
    },

    toggleFullscreen() {
      this.isFullscreen = !this.isFullscreen
      if (this.isFullscreen) {
        this.fullscreenToolbarVisible = true
      }
    },

    toggleFullscreenToolbar() {
      this.fullscreenToolbarVisible = !this.fullscreenToolbarVisible
    },

    async flushProgress() {
      if (this.fileId) {
        await flushSave(
          this.fileId,
          this.currentPage,
          this.totalPages,
          this.mode,
          this.fitMode,
          this.direction,
        )
      }
    },
  },
})
