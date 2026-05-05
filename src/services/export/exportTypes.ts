export type ExportMethod = 'downloaded' | 'saved-to-downloads' | 'saved-app-only' | 'failed'

export interface ExportResult {
  success: boolean
  method: ExportMethod
  message: string
}
