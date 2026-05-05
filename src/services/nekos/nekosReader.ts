import { decodeUint32LE, uint8ToText, base64ToUint8 } from '../../utils/bytes'
import { NekosError, ErrorCodes } from '../../utils/errors'
import { derivePasswordKey, verifyPasswordCheck } from '../crypto/passwordKeyService'
import { applyXorRegions } from '../crypto/xorObfuscationService'
import type { ShadeManifest } from '../../types/container'
import {
  NEKOS_MAGIC,
  HEADER_SIZE,
  NEKOS_V2_MAGIC,
  NEKOS_V2_HEADER_SIZE,
} from '../../types/container'

function validateV2HeaderLayout(headerBytes: Uint8Array): DataView {
  if (headerBytes.length < NEKOS_V2_HEADER_SIZE) {
    throw new NekosError('这不是有效的图册文件', ErrorCodes.INVALID_MAGIC)
  }

  if (uint8ToText(headerBytes.subarray(0, 14)) !== NEKOS_V2_MAGIC) {
    throw new NekosError('这不是有效的图册文件', ErrorCodes.INVALID_MAGIC)
  }

  const dv = new DataView(headerBytes.buffer, headerBytes.byteOffset, headerBytes.byteLength)
  const version = dv.getUint16(14, true)
  const headerLength = dv.getUint16(16, true)
  const manifestOffset = dv.getUint32(22, true)

  if (version !== 2) {
    throw new NekosError(`不支持的图册版本: ${version}`, ErrorCodes.UNSUPPORTED_VERSION)
  }

  if (headerLength !== NEKOS_V2_HEADER_SIZE || manifestOffset !== NEKOS_V2_HEADER_SIZE) {
    throw new NekosError('这不是有效的图册文件', ErrorCodes.INVALID_MAGIC)
  }

  return dv
}

function isValidImageHeader(bytes: Uint8Array, mime: string): boolean {
  if (mime === 'image/jpeg' && bytes.length >= 2) {
    return bytes[0] === 0xff && bytes[1] === 0xd8
  }
  if (mime === 'image/png' && bytes.length >= 4) {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    )
  }
  if (mime === 'image/webp' && bytes.length >= 4) {
    return bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
  }
  return true
}

export interface NekosBasicInfo {
  title: string
  pageCount: number
  version: number
  fileSize: number
  requiresPassword: boolean
}

export async function readNekosBasicInfo(blob: Blob): Promise<NekosBasicInfo> {
  if (blob.size < 14) {
    throw new NekosError('这不是有效的图册文件', ErrorCodes.INVALID_MAGIC)
  }

  const probeSize = Math.min(blob.size, 64)
  const probeSlice = blob.slice(0, probeSize)
  const probeBuf = await probeSlice.arrayBuffer()
  const probe = new Uint8Array(probeBuf)
  const magic14 = uint8ToText(probe.subarray(0, 14))

  if (magic14 === NEKOS_V2_MAGIC) {
    return _readV2BasicInfo(blob, probe)
  }

  if (uint8ToText(probe.subarray(0, 5)) === NEKOS_MAGIC) {
    return _readV1BasicInfo(blob)
  }

  throw new NekosError('这不是有效的图册文件', ErrorCodes.INVALID_MAGIC)
}

async function _readV2BasicInfo(blob: Blob, headerBytes: Uint8Array): Promise<NekosBasicInfo> {
  const dv = validateV2HeaderLayout(headerBytes)
  const version = dv.getUint16(14, true)
  const manifestOffset = dv.getUint32(22, true)
  const manifestLength = dv.getUint32(26, true)

  if (manifestOffset + manifestLength > blob.size) {
    throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
  }

  const manifestSlice = blob.slice(manifestOffset, manifestOffset + manifestLength)
  const manifestBuf = await manifestSlice.arrayBuffer()
  const manifestBytes = new Uint8Array(manifestBuf)
  const manifestJson = uint8ToText(manifestBytes)

  let manifest: ShadeManifest
  try {
    manifest = JSON.parse(manifestJson)
  } catch {
    throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
  }

  if (!manifest.pages || manifest.pages.length === 0) {
    throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
  }

  return {
    title: manifest.title || '未命名图册',
    pageCount: manifest.pages.length,
    version,
    fileSize: blob.size,
    requiresPassword: true,
  }
}

async function _readV1BasicInfo(blob: Blob): Promise<NekosBasicInfo> {
  if (blob.size < HEADER_SIZE) {
    throw new NekosError('这不是有效的图册文件', ErrorCodes.INVALID_MAGIC)
  }

  const headerSlice = blob.slice(0, HEADER_SIZE)
  const headerBuf = await headerSlice.arrayBuffer()
  const header = new Uint8Array(headerBuf)

  const version = decodeUint32LE(header, 5)
  if (version !== 1) {
    throw new NekosError(`不支持的图册版本: ${version}`, ErrorCodes.UNSUPPORTED_VERSION)
  }

  const manifestLength = decodeUint32LE(header, 9)
  if (HEADER_SIZE + manifestLength > blob.size) {
    throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
  }

  const manifestSlice = blob.slice(HEADER_SIZE, HEADER_SIZE + manifestLength)
  const manifestBuf = await manifestSlice.arrayBuffer()
  const manifestBytes = new Uint8Array(manifestBuf)
  const manifestJson = uint8ToText(manifestBytes)

  let manifest: ShadeManifest
  try {
    manifest = JSON.parse(manifestJson)
  } catch {
    throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
  }

  if (!manifest.pages || manifest.pages.length === 0) {
    throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
  }

  return {
    title: manifest.title || '未命名图册',
    pageCount: manifest.pages.length,
    version: 1,
    fileSize: blob.size,
    requiresPassword: true,
  }
}

export class NekosReader {
  private _blob: Blob | null = null
  private _manifest: ShadeManifest | null = null
  private _keyBytes: Uint8Array | null = null

  get manifest(): ShadeManifest {
    if (!this._manifest) {
      throw new NekosError('图册文件未打开', ErrorCodes.FILE_READ_FAILED)
    }
    return this._manifest
  }

  get isOpen(): boolean {
    return this._blob !== null && this._manifest !== null
  }

  async open(blob: Blob, password: string): Promise<void> {
    if (blob.size < 14) {
      throw new NekosError('这不是有效的图册文件', ErrorCodes.INVALID_MAGIC)
    }

    const probeSize = Math.min(blob.size, 64)
    const probeSlice = blob.slice(0, probeSize)
    const probeBuf = await probeSlice.arrayBuffer()
    const probe = new Uint8Array(probeBuf)

    const magic14 = uint8ToText(probe.subarray(0, 14))

    if (magic14 === NEKOS_V2_MAGIC) {
      await this._openV2(blob, password, probe)
    } else if (uint8ToText(probe.subarray(0, 5)) === NEKOS_MAGIC) {
      await this._openV1(blob, password, probe)
    } else {
      throw new NekosError('这不是有效的图册文件', ErrorCodes.INVALID_MAGIC)
    }
  }

  private async _openV2(blob: Blob, password: string, headerBytes: Uint8Array): Promise<void> {
    const dv = validateV2HeaderLayout(headerBytes)
    const manifestOffset = dv.getUint32(22, true)
    const manifestLength = dv.getUint32(26, true)

    const salt = headerBytes.slice(34, 50)
    const storedPasswordCheck = headerBytes.slice(50, 58)

    const keyBytes = await derivePasswordKey(password, salt)

    if (!(await verifyPasswordCheck(keyBytes, salt, storedPasswordCheck))) {
      throw new NekosError('访问码不正确', ErrorCodes.WRONG_PASSWORD)
    }

    if (manifestOffset + manifestLength > blob.size) {
      throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
    }

    const manifestSlice = blob.slice(manifestOffset, manifestOffset + manifestLength)
    const manifestBuf = await manifestSlice.arrayBuffer()
    const manifestBytes = new Uint8Array(manifestBuf)
    const manifestJson = uint8ToText(manifestBytes)

    let manifest: ShadeManifest
    try {
      manifest = JSON.parse(manifestJson)
    } catch {
      throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
    }

    if (!manifest.pages || manifest.pages.length === 0) {
      throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
    }

    this._blob = blob
    this._manifest = manifest
    this._keyBytes = keyBytes
  }

  private async _openV1(blob: Blob, password: string, headerBytes: Uint8Array): Promise<void> {
    if (blob.size < HEADER_SIZE) {
      throw new NekosError('这不是有效的图册文件', ErrorCodes.INVALID_MAGIC)
    }

    const version = decodeUint32LE(headerBytes, 5)
    if (version !== 1) {
      throw new NekosError(
        `不支持的图册版本: ${version}`,
        ErrorCodes.UNSUPPORTED_VERSION,
      )
    }

    const manifestLength = decodeUint32LE(headerBytes, 9)
    if (HEADER_SIZE + manifestLength > blob.size) {
      throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
    }

    const manifestSlice = blob.slice(HEADER_SIZE, HEADER_SIZE + manifestLength)
    const manifestBuf = await manifestSlice.arrayBuffer()
    const manifestBytes = new Uint8Array(manifestBuf)
    const manifestJson = uint8ToText(manifestBytes)

    let manifest: ShadeManifest
    try {
      manifest = JSON.parse(manifestJson)
    } catch {
      throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
    }

    if (!manifest.saltB64) {
      throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
    }

    if (!manifest.pages || manifest.pages.length === 0) {
      throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
    }

    const salt = base64ToUint8(manifest.saltB64)
    const keyBytes = await derivePasswordKey(password, salt)

    // Verify password by checking the first page's image header after de-obfuscation
    const firstPage = manifest.pages[0]
    const verifyLen = Math.min(32, firstPage.length)
    const verifySlice = blob.slice(firstPage.offset, firstPage.offset + verifyLen)
    const verifyBuf = await verifySlice.arrayBuffer()
    const verifyBytes = new Uint8Array(verifyBuf)

    if (firstPage.obfuscation.strategy !== 'none') {
      const headerRegions = firstPage.obfuscation.regions
        .map((r) => ({
          start: r.start,
          length: Math.min(r.length, verifyLen > r.start ? verifyLen - r.start : 0),
        }))
        .filter((r) => r.length > 0)
      applyXorRegions(verifyBytes, keyBytes, headerRegions)
    }

    if (!isValidImageHeader(verifyBytes, firstPage.mime)) {
      throw new NekosError('访问码不正确', ErrorCodes.WRONG_PASSWORD)
    }

    this._blob = blob
    this._manifest = manifest
    this._keyBytes = keyBytes
  }

  async readPage(index: number): Promise<Blob> {
    if (!this._blob || !this._manifest || !this._keyBytes) {
      throw new NekosError('图册文件未打开', ErrorCodes.FILE_READ_FAILED)
    }

    if (index < 0 || index >= this._manifest.pages.length) {
      throw new NekosError(`页码超出范围: ${index + 1}`, ErrorCodes.PAGE_OUT_OF_RANGE)
    }

    const pageMeta = this._manifest.pages[index]
    const { offset, length, mime, obfuscation } = pageMeta

    if (offset + length > this._blob.size) {
      throw new NekosError(
        '图片数据不完整，无法阅读',
        ErrorCodes.DECRYPT_FAILED,
      )
    }

    const pageSlice = this._blob.slice(offset, offset + length)
    const pageBuf = await pageSlice.arrayBuffer()
    const pageBytes = new Uint8Array(pageBuf)

    if (obfuscation.strategy !== 'none' && obfuscation.regions.length > 0) {
      applyXorRegions(pageBytes, this._keyBytes, obfuscation.regions)
    }

    return new Blob([pageBytes.buffer as ArrayBuffer], { type: mime || 'image/jpeg' })
  }

  close(): void {
    this._blob = null
    this._manifest = null
    this._keyBytes = null
  }
}
