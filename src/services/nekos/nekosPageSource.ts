import type { PageSource } from '../../types/reader'

export function createMockPageSource(
  index: number,
): PageSource {
  return {
    index,
    type: 'mock',
    url: '',
    mime: 'image/jpeg',
    name: `Page ${index + 1}`,
    isMock: true,
  }
}

export function createBlobPageSource(
  index: number,
  url: string,
  mime: string,
  name: string,
): PageSource {
  return {
    index,
    type: 'blobUrl',
    url,
    mime,
    name,
    isMock: false,
  }
}
