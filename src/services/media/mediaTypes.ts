export interface MediaSaveInput {
  /** Source type identifier */
  type: 'fileUri' | 'dataUrl' | 'blobUrl' | 'webUrl' | 'mock'
  /** The source data */
  data: string
}

export interface MediaSaveResult {
  success: boolean
  message: string
}

export interface IMediaSaveService {
  canSaveToGallery(): Promise<boolean>
  saveImageToGallery(input: MediaSaveInput): Promise<MediaSaveResult>
}
