export const APP_DIRS = {
  NEKOS: 'files/nekos/',
  COVERS: 'files/covers/',
  CACHE_PAGES: 'files/cache/pages/',
  EXPORT: 'files/export/',
} as const

export type AppDirectory = (typeof APP_DIRS)[keyof typeof APP_DIRS]

export interface AppFileEntry {
  name: string
  path: string
  size: number
  mime?: string
  modifiedAt?: number
}
