# Rent a Pup

Demo e-commerce SPA for practicing **Sentry** — rent puppies by the day, complete a mock checkout, and manage a lightweight profile (localStorage only).

## Quick start

```bash
npm install
cp .env.example .env.local
# Add your Sentry DSN to .env.local:
# VITE_SENTRY_DSN=https://…@….ingest….sentry.io/…

npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Manual test checklist

- [ ] Shop: add pups to pack, adjust days, open checkout
- [ ] Checkout: complete all steps (review → contact → schedule → payment → confirm)
- [ ] Profile: sign in, save contact details, see order after checkout
- [ ] Sentry: demo error button sends an issue; checkout sends info message
- [ ] Dev panel (bottom-right): `captureException`, `captureMessage`, failed fetch
- [ ] `npm run build` succeeds

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run lint` | ESLint |

## Sentry

See [docs/SENTRY_DEMO.md](docs/SENTRY_DEMO.md) for what to click and which Sentry products to explore (Issues, Performance, Replay, Releases, User context).

Release tag format: `rent-a-pup@<version>` from `package.json`.
