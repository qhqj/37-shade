import { NekosError } from '../../utils/errors'
import { uint8ToBase64 } from '../../utils/bytes'
import { createImportedFilename, stripNekosFilenameNoise } from '../../utils/filename'
import { writeAppFile } from '../files/appFileService'
import { putBlob } from '../files/webBlobStore'
import { buildFilePath, getAppBasePath } from '../files/filePathService'
import { APP_DIRS } from '../files/appFileTypes'
import { getLibraryFileRepository } from '../db/repositories/libraryFileRepository'
import type { NekosBasicInfo } from '../nekos/nekosReader'
import { readNekosBasicInfo } from '../nekos/nekosReader'
import type { ImportResult } from './nekosImportTypes'
import { isNativePlatform, isWebPlatform } from '../../utils/platform'

async function checkForDuplicates(
  filename: string,
  fileSize: number,
  pageCount: number,
): Promise<boolean> {
  try {
    const repo = getLibraryFileRepository()
    const files = await repo.listFiles()
    return files.some(
      (f) => f.filename === filename && f.fileSize === fileSize && f.pageCount === pageCount,
    )
  } catch {
    return false
  }
}

export async function importNekosFile(file: File): Promise<ImportResult> {
  try {
    if (!file) {
      return { success: false, message: '无法读取这个文件' }
    }

    // Read the file
    let buffer: ArrayBuffer
    try {
      buffer = await file.arrayBuffer()
    } catch {
      return { success: false, message: '无法读取这个文件' }
    }

    const blob = new Blob([buffer], { type: 'application/octet-stream' })

    // Validate and extract basic info
    let info: NekosBasicInfo
    try {
      info = await readNekosBasicInfo(blob)
    } catch (e) {
      if (e instanceof NekosError) {
        return { success: false, message: e.message }
      }
      return { success: false, message: '这不是有效的图册文件' }
    }

    // Check for potential duplicates
    const isDuplicate = await checkForDuplicates(file.name, file.size, info.pageCount)

    // Generate unique internal filename
    const internalName = createImportedFilename(file.name)
    const fileId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `nekos-imported-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const webBlobId = `web-blob:${fileId}`
    const filePath = isWebPlatform()
      ? webBlobId
      : buildFilePath(getAppBasePath(), APP_DIRS.NEKOS, internalName)

    // Copy to app private directory
    const bytes = new Uint8Array(buffer)
    const b64 = uint8ToBase64(bytes)

    let savedToFs = false
    try {
      await writeAppFile(filePath, b64)
      if (isWebPlatform()) {
        putBlob(webBlobId, blob)
      }
      savedToFs = true
    } catch (e) {
      console.warn('[Import] Failed to copy to app filesystem:', e)
    }

    const isWeb = !isNativePlatform()
    if (!savedToFs && !isWeb) {
      // Native platform but write failed — real error
      return { success: false, message: '图册添加失败' }
    }

    // Create library entry
    const fileItem = {
      id: fileId,
      name: internalName,
      title: info.title || stripNekosFilenameNoise(file.name) || '未命名图册',
      pageCount: info.pageCount,
      fileSize: info.fileSize,
      version: info.version,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      requiresPassword: info.requiresPassword,
      filePath: savedToFs ? filePath : '',
      sourceType: isWeb ? 'web-blob' as const : 'app-file' as const,
      blobId: isWeb ? webBlobId : undefined,
    }

    // Write to library_files DB
    try {
      const repo = getLibraryFileRepository()
      await repo.upsertFile({
        id: fileId,
        title: fileItem.title,
        filename: internalName,
        filePath: fileItem.filePath ?? '',
        fileSize: fileItem.fileSize,
        pageCount: fileItem.pageCount,
        formatVersion: fileItem.version,
        requiresPassword: fileItem.requiresPassword,
        coverPath: null,
        createdAt: fileItem.createdAt,
        updatedAt: fileItem.updatedAt,
        lastOpenedAt: null,
      })
    } catch (e) {
      console.warn('[Import] Failed to save to library DB:', e)
    }

    let message = '图册已添加'
    if (isDuplicate) {
      message = '这个图册可能已经添加过'
    } else if (isWeb) {
      message = '图册已临时打开'
    }

    return {
      success: true,
      message,
      fileId,
      fileItem,
    }
  } catch (e) {
    console.error('[Import] Unexpected error:', e)
    return { success: false, message: '图册添加失败' }
  }
}
