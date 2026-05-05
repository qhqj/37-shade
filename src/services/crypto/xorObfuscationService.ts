export interface XorRegion {
  start: number
  length: number
}

export function applyXorRegions(
  data: Uint8Array,
  keyBytes: Uint8Array,
  regions: XorRegion[],
): void {
  if (keyBytes.length === 0) return

  for (const region of regions) {
    const end = Math.min(region.start + region.length, data.length)
    for (let i = region.start; i < end; i++) {
      const offsetInPage = i
      const keyIdx = offsetInPage % keyBytes.length
      data[i] = data[i] ^ keyBytes[keyIdx]
    }
  }
}

export function cloneAndApplyXorRegions(
  data: Uint8Array,
  keyBytes: Uint8Array,
  regions: XorRegion[],
): Uint8Array {
  const clone = new Uint8Array(data)
  applyXorRegions(clone, keyBytes, regions)
  return clone
}
