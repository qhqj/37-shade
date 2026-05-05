import { createObfuscationPlan } from '../crypto/obfuscationRegionService'
import { derivePasswordKey, generateSalt, computePasswordCheck } from '../crypto/passwordKeyService'
import { cloneAndApplyXorRegions } from '../crypto/xorObfuscationService'
import { concatUint8 } from '../../utils/bytes'
import { NekosError, ErrorCodes } from '../../utils/errors'
import type { ShadeManifest, ShadePageMeta } from '../../types/container'
import {
  NEKOS_V2_MAGIC,
  NEKOS_V2_HEADER_SIZE,
  NEKOS_V2_FORMAT_VERSION,
  NEKOS_FLAG_REQUIRES_PASSWORD,
} from '../../types/container'

const VALID_MIME_PREFIXES = ['image/jpeg', 'image/png', 'image/webp']
const VALID_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']
const MAX_MANIFEST_OFFSET_PASSES = 5

function isImageFile(file: File): boolean {
  if (VALID_MIME_PREFIXES.includes(file.type)) return true
  const lower = file.name.toLowerCase()
  return VALID_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader()
    fr.onload = () => resolve(fr.result as ArrayBuffer)
    fr.onerror = () =>
      reject(new NekosError(`无法读取文件: ${file.name}`, ErrorCodes.FILE_READ_FAILED))
    fr.readAsArrayBuffer(file)
  })
}

function naturalSort(files: File[]): File[] {
  return [...files].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }),
  )
}

function buildV2Header(
  flags: number,
  manifestLength: number,
  pageCount: number,
  salt: Uint8Array,
  passwordCheck: Uint8Array,
): Uint8Array {
  const header = new Uint8Array(NEKOS_V2_HEADER_SIZE)
  const magicBytes = new TextEncoder().encode(NEKOS_V2_MAGIC)
  if (magicBytes.length !== 14) {
    throw new NekosError('这不是有效的图册文件', ErrorCodes.INVALID_MAGIC)
  }
  header.set(magicBytes, 0)

  const dv = new DataView(header.buffer, header.byteOffset, header.byteLength)
  dv.setUint16(14, NEKOS_V2_FORMAT_VERSION, true)
  dv.setUint16(16, NEKOS_V2_HEADER_SIZE, true)
  dv.setUint32(18, flags, true)
  dv.setUint32(22, NEKOS_V2_HEADER_SIZE, true) // manifestOffset = 64
  dv.setUint32(26, manifestLength, true)
  dv.setUint32(30, pageCount, true)
  header.set(salt, 34)
  header.set(passwordCheck, 50)
  // bytes 58-63 reserved, already zero
  return header
}

function encodeManifestWithStableOffsets(manifest: ShadeManifest): Uint8Array {
  let manifestBytes = new TextEncoder().encode(JSON.stringify(manifest))

  for (let pass = 0; pass < MAX_MANIFEST_OFFSET_PASSES; pass++) {
    let offset = NEKOS_V2_HEADER_SIZE + manifestBytes.length
    for (const page of manifest.pages) {
      page.offset = offset
      offset += page.length
    }

    const nextBytes = new TextEncoder().encode(JSON.stringify(manifest))
    if (nextBytes.length === manifestBytes.length) {
      return nextBytes
    }
    manifestBytes = nextBytes
  }

  throw new NekosError('图册信息损坏，无法打开', ErrorCodes.PARSE_MANIFEST_FAILED)
}

export interface CreateNekosResult {
  blob: Blob
  manifest: ShadeManifest
  filename: string
}

export async function createNekosBlob(
  title: string,
  images: File[],
  password: string,
  onProgress?: (current: number, total: number) => void,
): Promise<CreateNekosResult> {
  if (images.length === 0) {
    throw new NekosError('请至少选择一张图片', ErrorCodes.NO_IMAGES)
  }

  if (!password) {
    throw new NekosError('请输入访问码', ErrorCodes.NO_PASSWORD)
  }

  const validImages = images.filter(isImageFile)
  if (validImages.length === 0) {
    throw new NekosError('没有找到有效的图片文件（支持 jpg/png/webp）', ErrorCodes.NOT_AN_IMAGE)
  }

  const sorted = naturalSort(validImages)
  const salt = await generateSalt()
  const keyBytes = await derivePasswordKey(password, salt)
  const passwordCheck = await computePasswordCheck(keyBytes, salt)

  const allObfuscatedBytes: Uint8Array[] = []
  const pages: ShadePageMeta[] = []

  for (let i = 0; i < sorted.length; i++) {
    const file = sorted[i]
    const buffer = await readFileAsArrayBuffer(file)
    const originalBytes = new Uint8Array(buffer)
    const size = originalBytes.length
    const plan = createObfuscationPlan(size)
    const obfuscated = cloneAndApplyXorRegions(originalBytes, keyBytes, plan.regions)

    allObfuscatedBytes.push(obfuscated)
    pages.push({
      index: i,
      name: file.name,
      mime: file.type || 'image/jpeg',
      size,
      offset: 0,
      length: obfuscated.length,
      obfuscation: { strategy: plan.strategy, regions: plan.regions },
    })

    onProgress?.(i + 1, sorted.length)
  }

  // Build manifest (v2: saltB64 not needed — salt is in header)
  const manifest: ShadeManifest = {
    title,
    version: NEKOS_V2_FORMAT_VERSION,
    pageCount: pages.length,
    createdAt: Date.now(),
    pages: pages.map((p) => ({ ...p })),
  }

  const finalJsonBytes = encodeManifestWithStableOffsets(manifest)
  const flags = NEKOS_FLAG_REQUIRES_PASSWORD

  const header = buildV2Header(
    flags,
    finalJsonBytes.length,
    manifest.pageCount,
    salt,
    passwordCheck,
  )

  const binary = concatUint8(
    header,
    finalJsonBytes,
    ...allObfuscatedBytes,
  )

  return {
    blob: new Blob([binary.buffer as ArrayBuffer], { type: 'application/octet-stream' }),
    manifest,
    filename: '',
  }
}
