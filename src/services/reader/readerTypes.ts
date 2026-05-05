import type { ReaderMode, ReadingDirection } from '../../types'

export interface PageChangeEvent {
  currentPage: number
  totalPages: number
}

export interface ReaderNavigation {
  nextPage(): void
  prevPage(): void
  goToPage(page: number): void
  setMode(mode: ReaderMode): void
  setDirection(direction: ReadingDirection): void
  toggleToolbar(): void
}
