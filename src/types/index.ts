export type { ObfuscationRegion, ObfuscationStrategy, PageObfuscation, ShadePageMeta, ShadeManifest } from './container'
export { NEKOS_MAGIC, NEKOS_VERSION, HEADER_SIZE } from './container'
export type { PageSourceType, PageSource } from './reader'

export interface NekosFileItem {
  id: string
  name: string
  title: string
  pageCount: number
  fileSize: number
  version: number
  createdAt: number
  updatedAt: number
  requiresPassword: boolean
  coverUrl?: string
  filePath?: string
  sourceType?: 'app-file' | 'web-blob' | 'mock'
  blobId?: string
}

export type ReaderMode = 'vertical-scroll' | 'single-page'
export type ReadingDirection = 'ltr' | 'rtl'
export type FitMode = 'contain' | 'stretch'

export interface ReaderState {
  fileId: string
  currentPage: number
  totalPages: number
  mode: ReaderMode
  fitMode: FitMode
  direction: ReadingDirection
  toolbarVisible: boolean
}

export interface ReaderSettings {
  defaultMode: ReaderMode
  defaultDirection: ReadingDirection
  preloadPages: number
  keepScreenOn: boolean
}

export interface ToastMessage {
  id: string
  text: string
  type: 'info' | 'success' | 'error'
}
