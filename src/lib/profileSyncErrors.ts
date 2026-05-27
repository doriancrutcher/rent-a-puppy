import * as Sentry from '@sentry/react'

/**
 * Profile sync failures for demo / ownership testing.
 * Stack frames originate here so Sentry CODEOWNERS can route by path.
 */
export class ProfileSyncContractError extends Error {
  constructor(detail: string) {
    super(`ProfileSyncContractError: ${detail}`)
    this.name = 'ProfileSyncContractError'
  }
}

const STALE_MANIFEST_REASONS = [
  'etag mismatch after checkout',
  'orders vector length drift',
  'signedInAt newer than server watermark',
  'missing phone hash in manifest v3',
] as const

function pickReason(): string {
  return STALE_MANIFEST_REASONS[
    Math.floor(Math.random() * STALE_MANIFEST_REASONS.length)
  ]!
}

/** Report a profile sync contract violation (new issue fingerprint vs checkout errors). */
export function reportProfileSyncFailure(userId: string, email: string): void {
  try {
    throw new ProfileSyncContractError(
      `stale manifest for user ${userId} — ${pickReason()}`,
    )
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        feature_area: 'profile_sync',
        ownership_probe: 'profile_sync_errors',
        simulator: 'true',
      },
      extra: {
        userId,
        contactEmail: email,
        manifestVersion: 3,
      },
    })
  }
}
