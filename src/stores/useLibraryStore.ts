import { defineStore } from 'pinia'
import type { NekosFileItem } from '../types'
import { getMockLibrary, getMockFileById } from '../services/nekos/nekosMockService'
import { getLibraryFileRepository } from '../services/db/repositories/libraryFileRepository'
import type { LibraryFile } from '../services/db/repositories/libraryFileRepository'
import { isWebPlatform } from '../utils/platform'

function toNekosFileItem(lf: LibraryFile): NekosFileItem {
  const isWebBlob = isWebPlatform() && lf.filePath.startsWith('web-blob:')
  return {
    id: lf.id,
    name: lf.filename,
    title: lf.title,
    pageCount: lf.pageCount,
    fileSize: lf.fileSize,
    version: lf.formatVersion,
    createdAt: lf.createdAt,
    updatedAt: lf.updatedAt,
    requiresPassword: lf.requiresPassword,
    filePath: lf.filePath || undefined,
    sourceType: isWebBlob ? 'web-blob' : 'app-file',
    blobId: isWebBlob ? lf.filePath : undefined,
  }
}

export const useLibraryStore = defineStore('library', {
  state: () => ({
    files: [] as NekosFileItem[],
    loaded: false,
    dbReady: false,
  }),

  getters: {
    fileCount: (state) => state.files.length,
    isEmpty: (state) => state.files.length === 0,
  },

  actions: {
    async hydrate() {
      try {
        const repo = getLibraryFileRepository()
        const dbFiles = await repo.listFiles()
        if (dbFiles.length > 0) {
          this.files = dbFiles.map(toNekosFileItem)
          this.dbReady = true
          this.loaded = true
          return
        }
      } catch (e) {
        console.warn('[Library] DB not available, using mock data:', e)
      }

      if (!this.loaded) {
        this.loadMockLibrary()
      }
    },

    loadMockLibrary() {
      this.files = getMockLibrary()
      this.loaded = true
    },

    getFileById(id: string): NekosFileItem | undefined {
      const mock = getMockFileById(id)
      if (mock) return mock
      return this.files.find((f) => f.id === id)
    },

    async addFile(file: Partial<NekosFileItem> & { id: string }) {
      const now = Date.now()
      const nekFile: NekosFileItem = {
        id: file.id,
        name: file.name ?? '',
        title: file.title ?? '',
        pageCount: file.pageCount ?? 0,
        fileSize: file.fileSize ?? 0,
        version: file.version ?? 1,
        createdAt: file.createdAt ?? now,
        updatedAt: now,
        requiresPassword: file.requiresPassword ?? false,
        filePath: file.filePath ?? '',
        sourceType: file.sourceType,
        blobId: file.blobId,
      }
      this.files.unshift(nekFile)

      try {
        await getLibraryFileRepository().upsertFile({
          id: nekFile.id,
          title: nekFile.title,
          filename: nekFile.name,
          filePath: nekFile.filePath ?? '',
          fileSize: nekFile.fileSize,
          pageCount: nekFile.pageCount,
          formatVersion: nekFile.version,
          requiresPassword: nekFile.requiresPassword,
          coverPath: null,
          createdAt: nekFile.createdAt,
          updatedAt: now,
          lastOpenedAt: null,
        })
      } catch (e) {
        console.warn('[Library] Failed to save file to DB:', e)
      }
    },

    async removeFile(id: string) {
      this.files = this.files.filter((f) => f.id !== id)
      try {
        await getLibraryFileRepository().deleteFile(id)
      } catch (e) {
        console.warn('[Library] Failed to delete file from DB:', e)
      }
    },
  },
})
