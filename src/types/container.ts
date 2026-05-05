export interface ObfuscationRegion {
  start: number
  length: number
}

export type ObfuscationStrategy = 'none' | 'partial-xor' | 'full-xor'

export interface PageObfuscation {
  strategy: ObfuscationStrategy
  regions: ObfuscationRegion[]
}

export interface ShadePageMeta {
  index: number
  name: string
  mime: string
  size: number
  offset: number
  length: number
  obfuscation: PageObfuscation
}

export interface ShadeManifest {
  title: string
  version: number
  pageCount: number
  createdAt: number
  saltB64?: string
  pages: ShadePageMeta[]
}

/** v1 magic (5 bytes) */
export const NEKOS_MAGIC = 'NEKOS'

/** v1 header size */
export const HEADER_SIZE = 13

/** v1 format version */
export const NEKOS_VERSION = 1

/** v2 magic (14 bytes: "nekonekostart\n") */
export const NEKOS_V2_MAGIC = 'nekonekostart\n'

/** v2 header size */
export const NEKOS_V2_HEADER_SIZE = 64

/** v2 format version */
export const NEKOS_V2_FORMAT_VERSION = 2

/** v2 flags */
export const NEKOS_FLAG_REQUIRES_PASSWORD = 1
export const NEKOS_FLAG_MANIFEST_OBFUSCATED = 2
