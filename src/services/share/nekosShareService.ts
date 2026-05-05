import { isNativePlatform } from '../../utils/platform'
import { base64ToUint8 } from '../../utils/bytes'
import { readAppFile } from '../files/appFileService'
import { getBlob } from '../files/webBlobStore'
import { exportNekosFile } from '../export/nekosExportService'
import { NekosError, ErrorCodes } from '../../utils/errors'
import { NEKOS_MIME_TYPE, type NekosShareInput, type ShareResult } from './shareTypes'

const SHARE_CACHE_DIR = 'share'

function ensureNekosExtension(name: string): string {
  return /\.nekos$/i.test(name) ? name : `${name}.nekos`
}

function sanitizeShareFilename(name: string): string {
  const cleaned = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'nekos-book'
  return ensureNekosExtension(cleaned)
}

function isCancelError(e: unknown): boolean {
  if (e instanceof DOMException && e.name === 'AbortError') return true
  const msg = e instanceof Error ? e.message : String(e ?? '')
  return /cancel|abort|用户取消|已取消/i.test(msg)
}

async function loadNekosBlob(input: NekosShareInput): Promise<Blob> {
  if (!isNativePlatform() && input.blobId) {
    const blob = getBlob(input.blobId)
    if (blob) return blob
  }

  if (input.filePath) {
    const b64 = await readAppFile(input.filePath)
    if (b64) {
      const bytes = base64ToUint8(b64)
      return new Blob([bytes.buffer as ArrayBuffer], { type: NEKOS_MIME_TYPE })
    }
  }

  if (input.blobId) {
    const blob = getBlob(input.blobId)
    if (blob) return blob
  }

  throw new NekosError('无法读取这个图册', ErrorCodes.FILE_READ_FAILED)
}

async function shareOnNative(input: NekosShareInput): Promise<ShareResult> {
  if (!input.filePath) {
    throw new NekosError('无法读取这个图册', ErrorCodes.FILE_READ_FAILED)
  }

  const { Filesystem, Directory } = await import('@capacitor/filesystem')

  console.log('[Share] source path:', input.filePath)

  let sourceBase64: string
  try {
    sourceBase64 = await readAppFile(input.filePath)
  } catch (e) {
    console.error('[Share] readAppFile failed:', e)
    throw new NekosError('无法读取这个图册', ErrorCodes.FILE_READ_FAILED)
  }
  if (!sourceBase64) {
    throw new NekosError('无法读取这个图册', ErrorCodes.FILE_READ_FAILED)
  }
  console.log('[Share] source base64 length:', sourceBase64.length)

  try {
    await Filesystem.mkdir({
      path: SHARE_CACHE_DIR,
      directory: Directory.Cache,
      recursive: true,
    })
  } catch {
    // already exists, ignore
  }

  const safeFilename = sanitizeShareFilename(input.filename)
  const cachePath = `${SHARE_CACHE_DIR}/${safeFilename}`
  console.log('[Share] cache path:', cachePath)

  try {
    await Filesystem.deleteFile({ path: cachePath, directory: Directory.Cache })
  } catch {
    // not present, ignore
  }

  try {
    await Filesystem.writeFile({
      path: cachePath,
      directory: Directory.Cache,
      data: sourceBase64,
      recursive: true,
    })
  } catch (e) {
    console.error('[Share] writeFile to cache failed:', e)
    throw new NekosError('分享失败，请稍后重试', ErrorCodes.FILE_WRITE_FAILED)
  }

  let cacheStat: { size: number; uri?: string } | null = null
  try {
    const stat = await Filesystem.stat({ path: cachePath, directory: Directory.Cache })
    cacheStat = { size: Number(stat.size ?? 0), uri: stat.uri }
    console.log('[Share] cache stat:', cacheStat)
  } catch (e) {
    console.error('[Share] stat cache failed:', e)
    throw new NekosError('分享失败，请稍后重试', ErrorCodes.FILE_WRITE_FAILED)
  }

  if (!cacheStat || cacheStat.size <= 0) {
    throw new NekosError('分享失败，请稍后重试', ErrorCodes.FILE_WRITE_FAILED)
  }

  const { uri } = await Filesystem.getUri({
    path: cachePath,
    directory: Directory.Cache,
  })
  console.log('[Share] uri:', uri)

  const { Share } = await import('@capacitor/share')

  const shareOptions: {
    title: string
    text: string
    dialogTitle: string
    url?: string
    files?: string[]
  } = {
    title: input.title,
    text: '来自 37 Shade 的图册',
    dialogTitle: '分享图册',
  }

  // Capacitor Share 4.1+ supports `files`. Prefer it for file payloads;
  // keep `url` as a fallback compatible with older receivers.
  shareOptions.files = [uri]
  shareOptions.url = uri

  try {
    await Share.share(shareOptions)
    return {
      success: true,
      outcome: 'shared',
      message: '已打开分享面板',
    }
  } catch (e) {
    if (isCancelError(e)) {
      return {
        success: true,
        outcome: 'cancelled',
        message: '已取消分享',
      }
    }
    console.error('[Share] Share.share failed:', e)
    throw new NekosError('分享失败，请稍后重试', ErrorCodes.FILE_WRITE_FAILED)
  }
}

async function shareOnWeb(input: NekosShareInput): Promise<ShareResult> {
  const blob = await loadNekosBlob(input)
  const filename = sanitizeShareFilename(input.filename)
  const file = new File([blob], filename, { type: NEKOS_MIME_TYPE })

  const nav = navigator as Navigator & {
    canShare?: (data: { files?: File[] }) => boolean
    share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>
  }

  if (typeof nav.canShare === 'function' && nav.canShare({ files: [file] }) && typeof nav.share === 'function') {
    try {
      await nav.share({
        files: [file],
        title: input.title,
        text: '来自 37 Shade 的图册',
      })
      return {
        success: true,
        outcome: 'shared',
        message: '已打开分享面板',
      }
    } catch (e) {
      if (isCancelError(e)) {
        return {
          success: true,
          outcome: 'cancelled',
          message: '已取消分享',
        }
      }
      console.error('[Share] Web share failed, falling back:', e)
    }
  }

  const result = await exportNekosFile(blob, filename)
  if (!result.success) {
    throw new NekosError('分享失败，请稍后重试', ErrorCodes.FILE_WRITE_FAILED)
  }
  return {
    success: true,
    outcome: 'web-fallback-downloaded',
    message: '已下载图册，可手动分享',
  }
}

export async function shareNekosFile(input: NekosShareInput): Promise<ShareResult> {
  try {
    if (isNativePlatform()) {
      return await shareOnNative(input)
    }
    return await shareOnWeb(input)
  } catch (e) {
    if (isCancelError(e)) {
      return {
        success: true,
        outcome: 'cancelled',
        message: '已取消分享',
      }
    }
    console.error('[Share] Failed:', e)
    if (e instanceof NekosError) {
      return {
        success: false,
        outcome: 'failed',
        message: e.message,
      }
    }
    return {
      success: false,
      outcome: 'failed',
      message: '分享失败，请稍后重试',
    }
  }
}
