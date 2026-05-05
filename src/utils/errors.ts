export class NekosError extends Error {
  code: string
  constructor(message: string, code: string) {
    super(message)
    this.name = 'NekosError'
    this.code = code
  }
}

export const ErrorCodes = {
  NOT_AN_IMAGE: 'NOT_AN_IMAGE',
  NO_IMAGES: 'NO_IMAGES',
  NO_PASSWORD: 'NO_PASSWORD',
  INVALID_MAGIC: 'INVALID_MAGIC',
  UNSUPPORTED_VERSION: 'UNSUPPORTED_VERSION',
  PARSE_MANIFEST_FAILED: 'PARSE_MANIFEST_FAILED',
  DECRYPT_FAILED: 'DECRYPT_FAILED',
  FILE_READ_FAILED: 'FILE_READ_FAILED',
  FILE_WRITE_FAILED: 'FILE_WRITE_FAILED',
  CRYPTO_NOT_AVAILABLE: 'CRYPTO_NOT_AVAILABLE',
  PAGE_OUT_OF_RANGE: 'PAGE_OUT_OF_RANGE',
  WRONG_PASSWORD: 'WRONG_PASSWORD',
} as const
