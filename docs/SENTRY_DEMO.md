# Sentry demo guide — Rent a Pup

This app is intentionally instrumented so you can practice common Sentry workflows without a real backend.

## Setup

1. Create a **Browser** (or React) project in Sentry.
2. Copy the DSN into `.env.local` as `VITE_SENTRY_DSN`.
3. Run `npm run dev` and use the app normally.

If the DSN is missing, the app still runs; the dev panel warns you that events are not sent.

## What to try

### Auto traffic (dev panel)

The **Sentry demo** panel (bottom-right in `npm run dev`) can mimic users without clicking through checkout:

| Control | What it does |
|---------|----------------|
| **Run 1 session** | One synthetic journey: pack breadcrumbs → checkout steps → success message or westside payment error |
| **Start auto** | Repeats sessions on an interval (5s / 15s / 30s); sets random `Sentry.setUser` each time |
| **Error burst** | Rapid mix of checkout, pack warnings, and async throws |

All simulated events are tagged with `simulator: true` where applicable so you can filter them in Sentry.

**New for ownership testing:** ~18% of auto sessions emit `ProfileSyncContractError` from `src/lib/profileSyncErrors.ts` (tag `ownership_probe:profile_sync_errors`). This is a separate fingerprint from checkout payment errors—use it to verify CODEOWNERS / ownership rules on a first-seen issue.

### Issues (errors)

- On the shop page, click **Trigger demo error** — unhandled exception, good for ErrorBoundary + Issue details.
- In dev, open **Sentry demo** (bottom-right) → **captureException**.
- **Checkout payment bug:** add a pup → checkout → on **Schedule**, pick **Westside meetup** → complete payment. Sends `PaymentTerminalError: westside gateway rejected authorization` to Issues with checkout breadcrumbs and tags (`flow:rental_checkout`, `checkout:payment_failed`). Use Riverside or Downtown to complete checkout successfully.

### Messages & breadcrumbs

- Complete a checkout — sends an **info** message `Rental checkout completed (demo)` with order metadata.
- Walk through checkout steps — breadcrumbs `checkout_step:*` and `payment_submitted`.
- Add pups to pack — breadcrumb `add_to_pack`.

### Performance (tracing)

- Checkout payment runs inside span `checkout.pay` (`op: checkout.payment`).
- Page navigations between `/` and `/profile` are traced via `browserTracingIntegration`.

### Session Replay

- Replay is enabled (`replaysSessionSampleRate: 0.1`, `replaysOnErrorSampleRate: 1.0`).
- Trigger an error or use replay-linked issues to watch the session.

### User context

- Sign in on **Profile** (email + display name) — sets `Sentry.setUser` and `profile` context.
- Complete checkout with contact email — auto-creates/updates local profile and syncs user to Sentry.

### Releases

- Release is `rent-a-pup@<package.json version>`.
- Bump `version` in `package.json`, rebuild, and compare **Release health** in Sentry.

## Suggested exercises

1. Filter issues by `release:latest` after bumping version and redeploying preview build.
2. Open a checkout completion message and follow breadcrumbs back through the funnel.
3. Find a replay for a user who signed in on Profile, then triggered a demo error.
4. Create a saved search for `flow:rental_checkout` tag (from checkout message).

## Privacy note

`sendDefaultPii: true` is enabled for demo purposes so email/user attach to events. Do not use real customer PII in shared demo orgs.
