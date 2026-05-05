import { NekosError, ErrorCodes } from '../../utils/errors'
import { concatUint8 } from '../../utils/bytes'

const PBKDF2_ITERATIONS = 100_000
const KEY_LENGTH_BITS = 256
const PASSWORD_CHECK_CONTEXT = '37-shade-password-check-v2'

export async function generateSalt(): Promise<Uint8Array> {
  return crypto.getRandomValues(new Uint8Array(16))
}

export async function derivePasswordKey(
  password: string,
  salt: Uint8Array,
): Promise<Uint8Array> {
  if (!crypto.subtle) {
    throw new NekosError(
      '当前环境不支持访问码处理',
      ErrorCodes.CRYPTO_NOT_AVAILABLE,
    )
  }

  const enc = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  )

  const rawBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new Uint8Array(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    KEY_LENGTH_BITS,
  )

  return new Uint8Array(rawBits)
}

export async function computePasswordCheck(
  keyBytes: Uint8Array,
  salt: Uint8Array,
): Promise<Uint8Array> {
  const prefix = new TextEncoder().encode(PASSWORD_CHECK_CONTEXT)
  const combined = concatUint8(prefix, salt, keyBytes)
  const hash = await crypto.subtle.digest('SHA-256', new Uint8Array(combined))
  return new Uint8Array(hash).slice(0, 8)
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false

  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i]
  }
  return diff === 0
}

export async function verifyPasswordCheck(
  keyBytes: Uint8Array,
  salt: Uint8Array,
  expectedCheck: Uint8Array,
): Promise<boolean> {
  const actualCheck = await computePasswordCheck(keyBytes, salt)
  return constantTimeEqual(actualCheck, expectedCheck)
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}
