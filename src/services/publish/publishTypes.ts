import type { ShadeManifest } from '../../types/container'

export interface PublishInput {
  title: string
  password: string
  images: File[]
}

export interface PublishResult {
  success: boolean
  message: string
  fileId?: string
  filename?: string
  filePath?: string
  sourceType?: 'app-file' | 'web-blob'
  blobId?: string
  manifest?: ShadeManifest
  blobSize?: number
}

export interface PublishProgress {
  current: number
  total: number
  phase: 'processing' | 'saving' | 'done'
}
