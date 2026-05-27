import { useEffect, useRef, useState } from 'react'
import * as Sentry from '@sentry/react'
import { reportProfileSyncFailure } from '../lib/profileSyncErrors'
import {
  fireErrorBurst,
  runSimulatedSession,
  startAutoTraffic,
} from '../lib/trafficSimulator'
import './SentryDemoPanel.css'

type SessionStats = {
  success: number
  payment_failed: number
  browse_only: number
  profile_sync_failed: number
}

const INTERVAL_OPTIONS = [
  { label: '5s', ms: 5000 },
  { label: '15s', ms: 15000 },
  { label: '30s', ms: 30000 },
] as const

export function SentryDemoPanel() {
  const dsnConfigured = Boolean(import.meta.env.VITE_SENTRY_DSN)
  const [autoRunning, setAutoRunning] = useState(false)
  const [intervalMs, setIntervalMs] = useState(15000)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [stats, setStats] = useState<SessionStats>({
    success: 0,
    payment_failed: 0,
    browse_only: 0,
    profile_sync_failed: 0,
  })
  const stopRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      stopRef.current?.()
    }
  }, [])

  if (!import.meta.env.DEV) return null

  function notify(message: string) {
    setStatus(message)
    window.setTimeout(() => setStatus(null), 4500)
  }

  function recordResult(result: Awaited<ReturnType<typeof runSimulatedSession>>) {
    setStats((s) => ({ ...s, [result]: s[result] + 1 }))
  }

  async function handleOneSession() {
    if (busy) return
    setBusy(true)
    try {
      const result = await runSimulatedSession({ failureRate: 0.35 })
      recordResult(result)
      notify(`Session done: ${result.replace('_', ' ')}`)
    } finally {
      setBusy(false)
    }
  }

  function handleStartAuto() {
    if (autoRunning) return
    stopRef.current?.()
    stopRef.current = startAutoTraffic(
      intervalMs,
      (result) => {
        recordResult(result)
        setStatus(`Auto · last: ${result.replace('_', ' ')}`)
      },
      { failureRate: 0.35, includeFeedback: true },
    )
    setAutoRunning(true)
    notify(`Auto traffic every ${intervalMs / 1000}s — check Sentry Issues`)
  }

  function handleStopAuto() {
    stopRef.current?.()
    stopRef.current = null
    setAutoRunning(false)
    notify('Auto traffic stopped')
  }

  return (
    <aside className="sentry-demo-panel" aria-label="Sentry demo controls">
      <h2>Sentry demo (dev)</h2>
      {!dsnConfigured ? (
        <p className="sentry-demo-warn">
          Set <code>VITE_SENTRY_DSN</code> in <code>.env.local</code> to send
          events.
        </p>
      ) : null}

      <section className="sentry-demo-section">
        <h3>Auto traffic</h3>
        <p className="sentry-demo-copy">
          Mimics users: add to pack, checkout breadcrumbs, then success or
          westside payment error.
        </p>
        <label className="sentry-demo-interval">
          <span>Interval</span>
          <select
            value={intervalMs}
            disabled={autoRunning}
            onChange={(e) => setIntervalMs(Number(e.target.value))}
          >
            {INTERVAL_OPTIONS.map((o) => (
              <option key={o.ms} value={o.ms}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <div className="sentry-demo-actions">
          <button
            type="button"
            className="btn primary"
            disabled={!dsnConfigured || busy || autoRunning}
            onClick={() => void handleOneSession()}
          >
            Run 1 session
          </button>
          {!autoRunning ? (
            <button
              type="button"
              className="btn ghost"
              disabled={!dsnConfigured}
              onClick={handleStartAuto}
            >
              Start auto
            </button>
          ) : (
            <button type="button" className="btn ghost" onClick={handleStopAuto}>
              Stop auto
            </button>
          )}
        </div>
        {autoRunning ? (
          <p className="sentry-demo-running">Auto traffic running…</p>
        ) : null}
        <p className="sentry-demo-stats">
          Sessions — ok: {stats.success} · pay fail: {stats.payment_failed} ·
          profile sync: {stats.profile_sync_failed} · browse: {stats.browse_only}
        </p>
      </section>

      <section className="sentry-demo-section">
        <h3>Manual bursts</h3>
        <div className="sentry-demo-actions">
          <button
            type="button"
            className="btn ghost"
            disabled={!dsnConfigured}
            onClick={() => {
              reportProfileSyncFailure('manual-probe', 'probe@rent-a-pup.demo')
              notify('ProfileSyncContractError sent — new issue for ownership')
            }}
          >
            Profile sync error
          </button>
          <button
            type="button"
            className="btn ghost"
            disabled={!dsnConfigured}
            onClick={() => {
              fireErrorBurst(14)
              notify('Error burst sent — check Issues in ~30s')
            }}
          >
            Error burst
          </button>
          <button
            type="button"
            className="btn ghost"
            disabled={!dsnConfigured}
            onClick={() => {
              Sentry.captureException(
                new Error('Demo: captureException from dev panel'),
              )
              notify('captureException sent')
            }}
          >
            captureException
          </button>
          <button
            type="button"
            className="btn ghost"
            disabled={!dsnConfigured}
            onClick={() => {
              Sentry.captureMessage('Demo: custom message from dev panel', 'info')
              notify('captureMessage sent')
            }}
          >
            captureMessage
          </button>
          <button
            type="button"
            className="btn ghost"
            disabled={!dsnConfigured}
            onClick={() => {
              void fetch('https://invalid.rent-a-pup.demo/checkout')
              notify('Failed fetch fired')
            }}
          >
            failed fetch
          </button>
        </div>
      </section>

      {status ? (
        <p className="sentry-demo-status" role="status">
          {status}
        </p>
      ) : null}
    </aside>
  )
}
