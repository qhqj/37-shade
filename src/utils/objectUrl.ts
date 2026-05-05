export class ObjectUrlCache {
  private cache = new Map<number, string>()

  set(pageIndex: number, url: string): void {
    this.release(pageIndex)
    this.cache.set(pageIndex, url)
  }

  get(pageIndex: number): string | undefined {
    return this.cache.get(pageIndex)
  }

  release(pageIndex: number): void {
    const existing = this.cache.get(pageIndex)
    if (existing) {
      URL.revokeObjectURL(existing)
      this.cache.delete(pageIndex)
    }
  }

  releaseAll(): void {
    for (const url of this.cache.values()) {
      URL.revokeObjectURL(url)
    }
    this.cache.clear()
  }

  retain(pages: Set<number>): void {
    for (const [idx] of this.cache) {
      if (!pages.has(idx)) {
        this.release(idx)
      }
    }
  }

  get size(): number {
    return this.cache.size
  }
}
