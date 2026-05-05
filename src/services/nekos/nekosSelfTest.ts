import { createNekosBlob } from './nekosWriter'
import { NekosReader } from './nekosReader'
import { NekosError, ErrorCodes } from '../../utils/errors'

function makeTinyPngBytes(): Uint8Array {
  return new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
    0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
    0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82,
  ])
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

export async function runNekosRoundtripSelfTest(): Promise<void> {
  const originalBytes = makeTinyPngBytes()
  const originalBuffer = originalBytes.buffer.slice(
    originalBytes.byteOffset,
    originalBytes.byteOffset + originalBytes.byteLength,
  ) as ArrayBuffer
  const file = new File([originalBuffer], 'self-test.png', { type: 'image/png' })
  const password = '123456'

  const result = await createNekosBlob('自测图册', [file], password)

  const reader = new NekosReader()
  await reader.open(result.blob, password)
  const restoredBlob = await reader.readPage(0)
  const restoredBytes = new Uint8Array(await restoredBlob.arrayBuffer())

  if (!bytesEqual(originalBytes, restoredBytes)) {
    throw new NekosError('图片数据不完整，无法阅读', ErrorCodes.DECRYPT_FAILED)
  }

  reader.close()

  const wrongPasswordReader = new NekosReader()
  try {
    await wrongPasswordReader.open(result.blob, 'wrong-password')
  } catch (e) {
    if (e instanceof NekosError && e.message === '访问码不正确') {
      return
    }
    throw e
  } finally {
    wrongPasswordReader.close()
  }

  throw new NekosError('访问码不正确', ErrorCodes.WRONG_PASSWORD)
}
