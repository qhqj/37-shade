import { createNekosBlob } from '../nekos/nekosWriter'
import { writeAppFile } from '../files/appFileService'
import { getLibraryFileRepository } from '../db/repositories/libraryFileRepository'
import { APP_DIRS } from '../files/appFileTypes'
import { buildFilePath, getAppBasePath } from '../files/filePathService'
import { uint8ToBase64 } from '../../utils/bytes'
import { createNekosExportFilename, createNekosFilename } from '../../utils/filename'
import { isWebPlatform } from '../../utils/platform'
import { putBlob } from '../files/webBlobStore'
import { exportNekosFile } from '../export/nekosExportService'
import { NekosError } from '../../utils/errors'
import type { PublishInput, PublishResult, PublishProgress } from './publishTypes'

export async function publishNekos(
  input: PublishInput,
  onProgress?: (progress: PublishProgress) => void,
): Promise<PublishResult> {
  try {
    onProgress?.({ current: 0, total: input.images.length, phase: 'processing' })

    const filename = createNekosFilename(input.title)

    const result = await createNekosBlob(
      input.title,
      input.images,
      input.password,
      (current, total) => onProgress?.({ current, total, phase: 'processing' }),
    )

    onProgress?.({ current: input.images.length, total: input.images.length, phase: 'saving' })

    const fileId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `nekos-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const webBlobId = `web-blob:${fileId}`
    const filePath = isWebPlatform()
      ? webBlobId
      : buildFilePath(getAppBasePath(), APP_DIRS.NEKOS, filename)

    let savedToFs = false
    try {
      const blobBytes = await result.blob.arrayBuffer()
      const bytes = new Uint8Array(blobBytes)
      const b64 = uint8ToBase64(bytes)
      await writeAppFile(filePath, b64)
      if (isWebPlatform()) {
        putBlob(webBlobId, result.blob)
      }
      savedToFs = true
    } catch (e) {
      console.warn('[Publish] Failed to save to app filesystem:', e)
    }

    try {
      const repo = getLibraryFileRepository()
      await repo.upsertFile({
        id: fileId,
        title: input.title,
        filename,
        filePath: savedToFs ? filePath : '',
        fileSize: result.blob.size,
        pageCount: result.manifest.pageCount,
        formatVersion: result.manifest.version,
        requiresPassword: true,
        coverPath: null,
        createdAt: result.manifest.createdAt,
        updatedAt: Date.now(),
        lastOpenedAt: null,
      })
    } catch (e) {
      console.warn('[Publish] Failed to save to library DB:', e)
    }

    // Export to Downloads (Android) or trigger browser download (Web)
    try {
      await exportNekosFile(result.blob, createNekosExportFilename(input.title))
    } catch (e) {
      console.warn('[Publish] Export failed:', e)
    }

    onProgress?.({ current: 1, total: 1, phase: 'done' })

    return {
      success: true,
      message: isWebPlatform() ? '图册已下载，可在当前页面继续预览' : '图册已保存',
      fileId,
      filename,
      filePath: savedToFs ? filePath : '',
      sourceType: isWebPlatform() ? 'web-blob' : 'app-file',
      blobId: isWebPlatform() ? webBlobId : undefined,
      manifest: result.manifest,
      blobSize: result.blob.size,
    }
  } catch (e) {
    const message = e instanceof NekosError ? e.message : '发布失败，请重试'
    return { success: false, message }
  }
}
