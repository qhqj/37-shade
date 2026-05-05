import type { NekosFileItem } from '../../types'
import { mockFiles } from '../../config/mockData'

export function getMockLibrary(): NekosFileItem[] {
  return [...mockFiles]
}

export function getMockFileById(id: string): NekosFileItem | undefined {
  return mockFiles.find((f) => f.id === id)
}

export function getMockPageCount(fileId: string): number {
  const file = getMockFileById(fileId)
  return file?.pageCount ?? 0
}

export function getMockPageImageUrl(_fileId: string, _pageIndex: number): string {
  return ''
}
