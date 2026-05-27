import * as Sentry from '@sentry/react'
import { PUPPIES } from '../data/puppies'
import { reportProfileSyncFailure } from './profileSyncErrors'

const CHECKOUT_STEPS = [
  'review',
  'contact',
  'schedule',
  'payment',
] as const

const PICKUP_LOCATIONS = [
  { id: 'riverside', label: 'Riverside Dog Park' },
  { id: 'downtown', label: 'Downtown lounge' },
  { id: 'westside', label: 'Westside meetup' },
] as const

const DEMO_USERS = [
  { email: 'jamie@example.com', name: 'Jamie Rivera' },
  { email: 'alex.kim@example.com', name: 'Alex Kim' },
  { email: 'sam.patel@example.com', name: 'Sam Patel' },
  { email: 'riley.lee@example.com', name: 'Riley Lee' },
] as const

const BUGGY_LOCATION_ID = 'westside'

export type TrafficSimulatorOptions = {
  /** 0–1 chance of westside payment failure per session. Default 0.35 */
  failureRate?: number
  /** Also send captureFeedback occasionally. Default false */
  includeFeedback?: boolean
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!
}

function pickMany<T>(items: readonly T[], count: number): T[] {
  const shuffled = [...items].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, Math.min(count, items.length))
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function profileIdFromEmail(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

function generateOrderId(): string {
  const part = Date.now().toString(36).toUpperCase().slice(-8)
  return `RP-${part}`
}

function tomorrowIsoDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + randomBetween(1, 14))
  return d.toISOString().slice(0, 10)
}

/** One synthetic user session: pack → checkout breadcrumbs → success or payment error. */
export async function runSimulatedSession(
  options: TrafficSimulatorOptions = {},
): Promise<
  'success' | 'payment_failed' | 'browse_only' | 'profile_sync_failed'
> {
  const failureRate = options.failureRate ?? 0.35
  const user = pick(DEMO_USERS)

  Sentry.setUser({
    id: profileIdFromEmail(user.email),
    email: user.email,
    username: user.name,
  })
  Sentry.setContext('profile', {
    displayName: user.name,
    signedInAt: new Date().toISOString(),
  })

  const userId = profileIdFromEmail(user.email)

  // ~18% profile sync contract failure (distinct issue for ownership testing)
  if (Math.random() < 0.18) {
    Sentry.addBreadcrumb({
      category: 'profile',
      message: 'profile_sync_reconcile_started',
      level: 'info',
      data: { userId },
    })
    await delay(randomBetween(100, 300))
    reportProfileSyncFailure(userId, user.email)
    return 'profile_sync_failed'
  }

  const pups = pickMany(PUPPIES, randomBetween(1, 3))
  let totalCents = 0

  for (const puppy of pups) {
    const days = randomBetween(1, 4)
    totalCents += puppy.priceCentsPerDay * days
    Sentry.addBreadcrumb({
      category: 'pack',
      message: 'add_to_pack',
      level: 'info',
      data: { puppyId: puppy.id, name: puppy.name, days },
    })
    await delay(randomBetween(80, 220))
  }

  // ~15% browse without checkout
  if (Math.random() < 0.15) {
    Sentry.addBreadcrumb({
      category: 'shop',
      message: 'simulator_browse_exit',
      level: 'info',
    })
    return 'browse_only'
  }

  Sentry.addBreadcrumb({
    category: 'checkout',
    message: 'checkout_opened',
    level: 'info',
  })

  for (const step of CHECKOUT_STEPS) {
    Sentry.addBreadcrumb({
      category: 'checkout',
      message: `checkout_step:${step}`,
      level: 'info',
    })
    await delay(randomBetween(60, 180))
  }

  Sentry.addBreadcrumb({
    category: 'checkout',
    message: 'payment_submitted',
    level: 'info',
  })

  await delay(randomBetween(400, 900))

  const failPayment = Math.random() < failureRate
  const location = failPayment
    ? PICKUP_LOCATIONS.find((l) => l.id === BUGGY_LOCATION_ID)!
    : pick(PICKUP_LOCATIONS.filter((l) => l.id !== BUGGY_LOCATION_ID))

  const orderId = generateOrderId()
  const playDate = tomorrowIsoDate()

  if (failPayment) {
    const err = new Error(
      'PaymentTerminalError: westside gateway rejected authorization',
    )
    Sentry.captureException(err, {
      tags: {
        flow: 'rental_checkout',
        checkout: 'payment_failed',
        locationId: location.id,
        simulator: 'true',
      },
      extra: {
        orderId,
        estimatedTotalCents: totalCents,
        playDate,
        lineCount: pups.length,
        contactEmail: user.email,
      },
    })
    return 'payment_failed'
  }

  Sentry.captureMessage('Rental checkout completed (demo)', {
    level: 'info',
    tags: {
      flow: 'rental_checkout',
      checkout: 'complete',
      simulator: 'true',
    },
    extra: {
      orderId,
      estimatedTotalCents: totalCents,
      playDate,
      locationId: location.id,
      lineCount: pups.length,
    },
  })

  if (options.includeFeedback && Math.random() < 0.25) {
    Sentry.captureFeedback({
      message: pick([
        'Pickup was smooth, pups were great!',
        'App was easy but payment step felt slow.',
        'Would love more husky options near downtown.',
      ]),
      email: user.email,
      name: user.name,
    })
  }

  return 'success'
}

/** Rapid-fire mixed errors (checkout, pack, async) for noisy Issues streams. */
export function fireErrorBurst(count = 12): void {
  const templates = [
    () =>
      Sentry.captureException(
        new Error(
          `Partner API round-trip ${randomBetween(120, 8000)}ms exceeded budget`,
        ),
        { tags: { flow: 'rental_checkout', simulator: 'true' } },
      ),
    () =>
      Sentry.captureException(
        new Error('Pack capacity soft-limit advisory'),
        {
          level: 'warning',
          tags: { feature_area: 'pack', simulator: 'true' },
        },
      ),
    () => reportProfileSyncFailure('sim-burst-user', 'burst@rent-a-pup.demo'),
    () =>
      Sentry.captureException(
        new Error(
          'PaymentTerminalError: westside gateway rejected authorization',
        ),
        {
          tags: {
            flow: 'rental_checkout',
            checkout: 'payment_failed',
            simulator: 'true',
          },
        },
      ),
    () => {
      window.setTimeout(() => {
        throw new Error(
          `Scheduler lease slot ${randomBetween(0, 7)} missed heartbeat`,
        )
      }, 0)
    },
  ]

  for (let i = 0; i < count; i++) {
    pick(templates)()
  }
}

export function startAutoTraffic(
  intervalMs: number,
  onSession: (result: Awaited<ReturnType<typeof runSimulatedSession>>) => void,
  options?: TrafficSimulatorOptions,
): () => void {
  let running = true

  const tick = () => {
    if (!running) return
    void runSimulatedSession(options).then(onSession)
  }

  tick()
  const id = window.setInterval(tick, intervalMs)

  return () => {
    running = false
    window.clearInterval(id)
  }
}
