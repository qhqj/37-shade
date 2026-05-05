export interface NekosShareInput {
  id: string
  title: string
  filename: string
  filePath?: string
  blobId?: string
  sourceType?: 'app-file' | 'web-blob' | 'mock'
}

export type ShareOutcome = 'shared' | 'cancelled' | 'web-fallback-downloaded' | 'failed'

export interface ShareResult {
  success: boolean
  outcome: ShareOutcome
  message: string
}

export const NEKOS_MIME_TYPE = 'application/octet-stream'
