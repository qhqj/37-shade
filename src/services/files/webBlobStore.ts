const blobStore = new Map<string, Blob>()
const base64Store = new Map<string, string>()

export function putBlob(id: string, blob: Blob): void {
  blobStore.set(id, blob)
}

export function getBlob(id: string): Blob | null {
  return blobStore.get(id) ?? null
}

export function deleteBlob(id: string): void {
  blobStore.delete(id)
  base64Store.delete(id)
}

export function clearBlobs(): void {
  blobStore.clear()
  base64Store.clear()
}

export function putBase64(id: string, base64: string): void {
  base64Store.set(id, base64)
}

export function getBase64(id: string): string | null {
  return base64Store.get(id) ?? null
}
