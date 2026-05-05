import type { NekosFileItem } from '../../types'

export interface ImportResult {
  success: boolean
  message: string
  fileId?: string
  fileItem?: NekosFileItem
}

export interface NekosBasicInfo {
  title: string
  pageCount: number
  version: number
  fileSize: number
  requiresPassword: boolean
}
