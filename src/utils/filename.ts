export function sanitizeFilename(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'shade-book'
}

function shortId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 8)
  }
  return Math.random().toString(36).slice(2, 10)
}

export function stripNekosFilenameNoise(name: string): string {
  return name
    .replace(/\.nekos$/i, '')
    .replace(/-(?:imported-)?\d{8}-\d{6}$/i, '')
    .replace(/-[0-9a-f]{8}$/i, '')
    .trim()
}

export function createImportedFilename(originalName: string): string {
  const base = stripNekosFilenameNoise(originalName)
  const safe = sanitizeFilename(base).substring(0, 60)
  return `${safe}-${shortId()}.nekos`
}

export function createNekosFilename(title: string): string {
  const safe = sanitizeFilename(title).substring(0, 80)
  return `${safe}-${shortId()}.nekos`
}

export function createNekosExportFilename(title: string): string {
  const safe = sanitizeFilename(stripNekosFilenameNoise(title)).substring(0, 80)
  return `${safe}.nekos`
}
