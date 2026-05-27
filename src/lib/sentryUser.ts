import * as Sentry from '@sentry/react'
import type { UserProfile } from './storage'

export function syncSentryUser(profile: UserProfile | null): void {
  if (!profile) {
    Sentry.setUser(null)
    Sentry.setContext('profile', null)
    return
  }

  Sentry.setUser({
    id: profile.id,
    email: profile.email,
    username: profile.displayName,
  })
  Sentry.setContext('profile', {
    displayName: profile.displayName,
    phone: profile.phone,
    signedInAt: profile.signedInAt,
  })
}
