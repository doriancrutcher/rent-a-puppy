import type { UserProfile } from './storage'

export type DemoContact = {
  fullName: string
  email: string
  phone: string
  notes: string
}

export type DemoSchedule = {
  playDate: string
  locationId: string
}

export type DemoPayment = {
  cardNumber: string
  nameOnCard: string
  expiry: string
  cvv: string
}

function tomorrowIsoDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** Prefilled values for local Sentry/checkout testing (dev only). */
export function getDemoCheckoutData(
  profile: UserProfile | null,
  defaultLocationId: string,
): {
  contact: DemoContact
  schedule: DemoSchedule
  payment: DemoPayment
} {
  const name = profile?.displayName || 'Jamie Rivera'
  return {
    contact: {
      fullName: name,
      email: profile?.email || 'jamie@example.com',
      phone: profile?.phone || '(555) 010-4242',
      notes: profile?.notes || 'Demo checkout — Sentry practice',
    },
    schedule: {
      playDate: tomorrowIsoDate(),
      locationId: defaultLocationId,
    },
    payment: {
      cardNumber: '4242 4242 4242 4242',
      nameOnCard: name,
      expiry: '12/30',
      cvv: '123',
    },
  }
}
