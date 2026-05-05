export function getAppBasePath(): string {
  return '37shade/'
}

export function buildFilePath(...segments: string[]): string {
  return segments.filter(Boolean).join('/')
}

export function getNekosFilePath(filename: string): string {
  return buildFilePath(getAppBasePath(), 'files/nekos', filename)
}

export function getCoverFilePath(filename: string): string {
  return buildFilePath(getAppBasePath(), 'files/covers', filename)
}

export function getCachePagePath(fileId: string, pageIndex: number): string {
  return buildFilePath(getAppBasePath(), 'files/cache/pages', `${fileId}_page_${pageIndex}.webp`)
}

export function getExportFilePath(filename: string): string {
  return buildFilePath(getAppBasePath(), 'files/export', filename)
}
