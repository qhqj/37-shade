export const NEKOS_MAGIC = 'NEKOS' as const
export const NEKOS_VERSION = 1 as const
export const NEKOS_EXTENSION = '.nekos' as const

export interface NekosHeader {
  magic: typeof NEKOS_MAGIC
  version: typeof NEKOS_VERSION
  manifestOffset: number
  manifestLength: number
}

export interface NekosManifest {
  title: string
  pageCount: number
  createdAt: number
  pages: NekosPageItem[]
}

export interface NekosPageItem {
  index: number
  name: string
  mime: 'image/jpeg' | 'image/png' | 'image/webp'
  size: number
  offset: number
  length: number
  obfuscation: NekosObfuscationInfo
}

export interface NekosObfuscationInfo {
  strategy: 'none' | 'partial-xor' | 'full-xor' | 'aes-ctr-partial'
  regions: NekosObfuscationRegion[]
}

export interface NekosObfuscationRegion {
  start: number
  length: number
}
