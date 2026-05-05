import { clamp } from '../../utils/clamp'

export function validatePage(page: number, totalPages: number): number {
  return clamp(page, 1, totalPages)
}

export function nextPage(current: number, total: number): number {
  return clamp(current + 1, 1, total)
}

export function prevPage(current: number, total: number): number {
  return clamp(current - 1, 1, total)
}

export function getPreloadPages(
  current: number,
  total: number,
  radius: number,
): number[] {
  const pages: number[] = []
  for (let i = current - radius; i <= current + radius; i++) {
    if (i >= 1 && i <= total) {
      pages.push(i)
    }
  }
  return pages
}
