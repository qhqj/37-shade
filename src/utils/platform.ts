export type PlatformName = 'android' | 'ios' | 'web' | string

function getCapacitor(): { isNativePlatform?: () => boolean; getPlatform?: () => string } | null {
  if (typeof window === 'undefined') return null
  return (window as typeof window & { Capacitor?: unknown }).Capacitor as
    | { isNativePlatform?: () => boolean; getPlatform?: () => string }
    | undefined
    || null
}

export function isNativePlatform(): boolean {
  try {
    return getCapacitor()?.isNativePlatform?.() === true
  } catch {
    return false
  }
}

export function isWebPlatform(): boolean {
  return !isNativePlatform()
}

export function getPlatformName(): PlatformName {
  try {
    return getCapacitor()?.getPlatform?.() || 'web'
  } catch {
    return 'web'
  }
}
