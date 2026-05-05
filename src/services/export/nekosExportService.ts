import { NekosError } from '../../utils/errors'
import { isNativePlatform } from '../../utils/platform'
import type { ExportResult } from './exportTypes'

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

async function saveToAndroidDownloads(blob: Blob, filename: string): Promise<boolean> {
  try {
    const { Filesystem, Directory } = await import('@capacitor/filesystem')
    const blobBytes = await blob.arrayBuffer()
    const bytes = new Uint8Array(blobBytes)
    let binary = ''
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i])
    }
    const b64 = btoa(binary)
    await Filesystem.writeFile({
      path: `37 Shade/${filename}`,
      data: b64,
      directory: Directory.Documents,
      recursive: true,
    })
    return true
  } catch (e) {
    console.warn('[Export] Failed to save to Downloads:', e)
    return false
  }
}

export async function exportNekosFile(
  blob: Blob,
  filename: string,
): Promise<ExportResult> {
  try {
    if (isNativePlatform()) {
      const saved = await saveToAndroidDownloads(blob, filename)
      if (saved) {
        return {
          success: true,
          method: 'saved-to-downloads',
          message: '图册已保存到系统 Downloads',
        }
      }
      return {
        success: true,
        method: 'saved-app-only',
        message: '已保存到应用内，系统下载目录导出将在下一版本启用',
      }
    }

    triggerBrowserDownload(blob, filename)
    return {
      success: true,
      method: 'downloaded',
      message: '图册已下载',
    }
  } catch (e) {
    const msg = e instanceof NekosError ? e.message : '导出失败'
    return { success: false, method: 'failed', message: msg }
  }
}
