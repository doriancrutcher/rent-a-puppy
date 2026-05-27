export const STORAGE_KEYS = {
  profile: 'rent-a-pup:profile',
  orders: 'rent-a-pup:orders',
} as const

export type UserProfile = {
  id: string
  email: string
  displayName: string
  phone: string
  notes: string
  signedInAt: string
}

export type OrderLine = {
  puppyId: string
  puppyName: string
  days: number
  lineCents: number
}

export type Order = {
  id: string
  lines: OrderLine[]
  totalCents: number
  playDate: string
  locationId: string
  locationLabel: string
  placedAt: string
  contactEmail: string
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function saveJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100)
}
