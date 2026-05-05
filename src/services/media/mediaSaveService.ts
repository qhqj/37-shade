import type { MediaSaveInput, MediaSaveResult, IMediaSaveService } from './mediaTypes'

class MediaSaveServiceImpl implements IMediaSaveService {
  async canSaveToGallery(): Promise<boolean> {
    try {
      const { Media } = await import('@capacitor-community/media')
      await Media.savePhoto({ path: '' })
      return true
    } catch {
      return false
    }
  }

  async saveImageToGallery(input: MediaSaveInput): Promise<MediaSaveResult> {
    if (input.type === 'mock') {
      return { success: false, message: '当前为模拟页面，无法保存真实图片' }
    }

    if (input.type === 'blobUrl') {
      return { success: false, message: '暂不支持保存 Blob 图片' }
    }

    // For fileUri, dataUrl, webUrl — delegate to the native plugin
    try {
      const { Media } = await import('@capacitor-community/media')
      let path = input.data

      if (input.type === 'dataUrl') {
        // Strip data URL prefix, pass the base64 portion
        const match = input.data.match(/^data:image\/\w+;base64,(.+)/)
        if (!match) {
          return { success: false, message: '无效的图片数据' }
        }
        path = match[1]
      }

      await Media.savePhoto({ path, albumIdentifier: '37 Shade' })
      return { success: true, message: '已保存到相册' }
    } catch (e) {
      const msg = e instanceof Error ? e.message : '未知错误'
      return { success: false, message: `保存失败，请检查相册权限: ${msg}` }
    }
  }
}

let instance: IMediaSaveService | null = null

export function getMediaSaveService(): IMediaSaveService {
  if (!instance) {
    instance = new MediaSaveServiceImpl()
  }
  return instance
}
