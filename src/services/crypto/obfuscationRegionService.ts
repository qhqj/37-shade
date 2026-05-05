const KB = 1024
const MB = 1024 * KB

export interface ObfuscationPlan {
  strategy: 'partial-xor' | 'full-xor'
  regions: Array<{ start: number; length: number }>
}

export function createObfuscationPlan(size: number): ObfuscationPlan {
  if (size <= 512 * KB) {
    return {
      strategy: 'full-xor',
      regions: normalizeRegions([{ start: 0, length: size }], size),
    }
  }

  if (size <= 5 * MB) {
    const third = Math.floor(size / 3)
    return {
      strategy: 'partial-xor',
      regions: normalizeRegions(
        [
          { start: 0, length: 256 * KB },
          { start: third, length: 64 * KB },
          { start: third * 2, length: 64 * KB },
          { start: size - 64 * KB, length: 64 * KB },
        ],
        size,
      ),
    }
  }

  if (size <= 50 * MB) {
    return {
      strategy: 'partial-xor',
      regions: normalizeRegions(
        [
          { start: 0, length: 512 * KB },
          { start: Math.floor(size * 0.2), length: 128 * KB },
          { start: Math.floor(size * 0.35), length: 128 * KB },
          { start: Math.floor(size * 0.5), length: 128 * KB },
          { start: Math.floor(size * 0.65), length: 128 * KB },
          { start: Math.floor(size * 0.78), length: 128 * KB },
          { start: Math.floor(size * 0.9), length: 128 * KB },
          { start: size - 128 * KB, length: 128 * KB },
        ],
        size,
      ),
    }
  }

  const midSegments: Array<{ start: number; length: number }> = []
  for (let i = 1; i <= 12; i++) {
    midSegments.push({
      start: Math.floor(size * (i / 13)),
      length: 128 * KB,
    })
  }

  return {
    strategy: 'partial-xor',
    regions: normalizeRegions(
      [
        { start: 0, length: 1 * MB },
        ...midSegments,
        { start: size - 256 * KB, length: 256 * KB },
      ],
      size,
    ),
  }
}

export function normalizeRegions(
  regions: Array<{ start: number; length: number }>,
  size: number,
): Array<{ start: number; length: number }> {
  const clipped = regions
    .map((r) => ({
      start: Math.max(0, Math.min(r.start, size - 1)),
      length: Math.min(r.length, Math.max(0, size - r.start)),
    }))
    .filter((r) => r.length > 0)

  clipped.sort((a, b) => a.start - b.start)

  const merged: Array<{ start: number; length: number }> = []
  for (const r of clipped) {
    const last = merged[merged.length - 1]
    if (last && last.start + last.length >= r.start) {
      const newEnd = Math.max(last.start + last.length, r.start + r.length)
      last.length = newEnd - last.start
    } else {
      merged.push({ start: r.start, length: r.length })
    }
  }

  return merged
}
