export type PageSourceType = 'mock' | 'blobUrl' | 'fileUri'

export interface PageSource {
  index: number
  type: PageSourceType
  url: string
  mime: string
  name: string
  isMock: boolean
}
