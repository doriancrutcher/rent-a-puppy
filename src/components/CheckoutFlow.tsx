import { useEffect, useMemo, useState } from 'react'
import * as Sentry from '@sentry/react'
import { useProfile } from '../context/ProfileContext'
import type { Puppy } from '../data/puppies'
import { getDemoCheckoutData } from '../lib/demoCheckout'
import { formatMoney, type Order, type OrderLine } from '../lib/storage'

const isDevCheckout = import.meta.env.DEV

export type CheckoutStep = 'review' | 'contact' | 'schedule' | 'payment' | 'success'

const STEPS: { id: CheckoutStep; label: string }[] = [
  { id: 'review', label: 'Review' },
  { id: 'contact', label: 'Your details' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'payment', label: 'Payment' },
  { id: 'success', label: 'Confirmation' },
]

const PICKUP_LOCATIONS = [
  { id: 'riverside', label: 'Riverside Dog Park · kiosk pickup' },
  { id: 'downtown', label: 'Downtown lounge · 412 Maple St' },
  { id: 'westside', label: 'Westside meetup · Carter Field lot' },
]

/** Demo bug: payment fails at this pickup location and reports to Sentry. */
const BUGGY_LOCATION_ID = 'westside'

type ContactForm = {
  fullName: string
  email: string
  phone: string
  notes: string
}

type ScheduleForm = {
  playDate: string
  locationId: string
}

type PaymentForm = {
  cardNumber: string
  nameOnCard: string
  expiry: string
  cvv: string
}

export type CompletedOrder = Order & {
  contactName: string
  contactPhone: string
  contactNotes: string
}

function stepIndex(step: CheckoutStep) {
  return STEPS.findIndex((s) => s.id === step)
}

function generateOrderId() {
  const part = Date.now().toString(36).toUpperCase().slice(-8)
  return `RP-${part}`
}

type CheckoutFlowProps = {
  onDismiss: () => void
  onFlowComplete: () => void
  puppies: Puppy[]
  pack: Record<string, number>
  onOrderPlaced: (order: CompletedOrder) => void
}

export function CheckoutFlow({
  onDismiss,
  onFlowComplete,
  puppies,
  pack,
  onOrderPlaced,
}: CheckoutFlowProps) {
  const { profile } = useProfile()
  const demoDefaults = useMemo(
    () =>
      isDevCheckout
        ? getDemoCheckoutData(profile, PICKUP_LOCATIONS[0].id)
        : null,
    [profile],
  )

  const [step, setStep] = useState<CheckoutStep>('review')
  const [contact, setContact] = useState<ContactForm>(
    () =>
      demoDefaults?.contact ?? {
        fullName: '',
        email: '',
        phone: '',
        notes: '',
      },
  )
  const [schedule, setSchedule] = useState<ScheduleForm>(
    () =>
      demoDefaults?.schedule ?? {
        playDate: '',
        locationId: PICKUP_LOCATIONS[0].id,
      },
  )
  const [payment, setPayment] = useState<PaymentForm>(
    () =>
      demoDefaults?.payment ?? {
        cardNumber: '',
        nameOnCard: '',
        expiry: '',
        cvv: '',
      },
  )
  const [processing, setProcessing] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [orderId, setOrderId] = useState<string | null>(null)

  const estimatedTotalCents = useMemo(() => {
    return puppies.reduce((sum, p) => {
      const days = pack[p.id] ?? 0
      return sum + p.priceCentsPerDay * days
    }, 0)
  }, [puppies, pack])

  const lines = useMemo(
    () =>
      puppies
        .filter((p) => (pack[p.id] ?? 0) > 0)
        .map((p) => ({
          puppy: p,
          days: pack[p.id] ?? 0,
          lineCents: p.priceCentsPerDay * (pack[p.id] ?? 0),
        })),
    [puppies, pack],
  )

  useEffect(() => {
    document.body.classList.add('checkout-open')
    return () => document.body.classList.remove('checkout-open')
  }, [])

  function logCheckoutStep(next: CheckoutStep) {
    Sentry.addBreadcrumb({
      category: 'checkout',
      message: `checkout_step:${next}`,
      level: 'info',
    })
  }

  function fillDemoData() {
    if (!isDevCheckout) return
    const demo = getDemoCheckoutData(profile, PICKUP_LOCATIONS[0].id)
    setContact(demo.contact)
    setSchedule(demo.schedule)
    setPayment(demo.payment)
    setPaymentError(null)
  }

  function handleDismiss() {
    if (processing) return
    onDismiss()
  }

  function goNext() {
    const order = STEPS.map((s) => s.id)
    const i = order.indexOf(step)
    if (i < 0 || i >= order.length - 1) return
    const next = order[i + 1] as CheckoutStep
    logCheckoutStep(next)
    setStep(next)
  }

  function goBack() {
    const order = STEPS.map((s) => s.id)
    const i = order.indexOf(step)
    if (i <= 0) return
    const prev = order[i - 1] as CheckoutStep
    logCheckoutStep(prev)
    setStep(prev)
  }

  function validateContact(): boolean {
    return (
      contact.fullName.trim().length > 0 &&
      contact.email.includes('@') &&
      contact.phone.trim().length > 0
    )
  }

  function validateSchedule(): boolean {
    return schedule.playDate.length > 0 && schedule.locationId.length > 0
  }

  function validatePayment(): boolean {
    return (
      payment.cardNumber.replace(/\s/g, '').length >= 12 &&
      payment.nameOnCard.trim().length > 0 &&
      /^\d{2}\/\d{2}$/.test(payment.expiry.trim()) &&
      payment.cvv.trim().length >= 3
    )
  }

  function handleContinue() {
    if (step === 'contact' && !validateContact()) return
    if (step === 'schedule' && !validateSchedule()) return
    goNext()
  }

  function handlePay() {
    if (!validatePayment() || processing) return
    setProcessing(true)
    setPaymentError(null)
    Sentry.addBreadcrumb({
      category: 'checkout',
      message: 'payment_submitted',
      level: 'info',
    })

    Sentry.startSpan({ name: 'checkout.pay', op: 'checkout.payment' }, () => {
      window.setTimeout(() => {
        if (schedule.locationId === BUGGY_LOCATION_ID) {
          const err = new Error(
            'PaymentTerminalError: westside gateway rejected authorization',
          )
          Sentry.captureException(err, {
            tags: {
              flow: 'rental_checkout',
              checkout: 'payment_failed',
              locationId: schedule.locationId,
            },
            extra: {
              estimatedTotalCents,
              playDate: schedule.playDate,
              lineCount: lines.length,
              contactEmail: contact.email.trim(),
            },
          })
          setProcessing(false)
          setPaymentError(
            'Payment failed at Westside meetup (demo bug — check Sentry Issues). Try Riverside or Downtown to complete checkout.',
          )
          return
        }

        const id = generateOrderId()
        const locationLabel =
          PICKUP_LOCATIONS.find((l) => l.id === schedule.locationId)?.label ??
          schedule.locationId

        const orderLines: OrderLine[] = lines.map(({ puppy, days, lineCents }) => ({
          puppyId: puppy.id,
          puppyName: puppy.name,
          days,
          lineCents,
        }))

        const completed: CompletedOrder = {
          id,
          lines: orderLines,
          totalCents: estimatedTotalCents,
          playDate: schedule.playDate,
          locationId: schedule.locationId,
          locationLabel,
          placedAt: new Date().toISOString(),
          contactEmail: contact.email.trim(),
          contactName: contact.fullName.trim(),
          contactPhone: contact.phone.trim(),
          contactNotes: contact.notes.trim(),
        }

        setOrderId(id)
        setProcessing(false)
        setStep('success')
        logCheckoutStep('success')

        Sentry.captureMessage('Rental checkout completed (demo)', {
          level: 'info',
          tags: { flow: 'rental_checkout', checkout: 'complete' },
          extra: {
            orderId: id,
            estimatedTotalCents,
            playDate: schedule.playDate,
            locationId: schedule.locationId,
            lineCount: lines.length,
          },
        })

        onOrderPlaced(completed)
      }, 1600)
    })
  }

  function handleDone() {
    setContact({
      fullName: '',
      email: '',
      phone: '',
      notes: '',
    })
    setSchedule({
      playDate: '',
      locationId: PICKUP_LOCATIONS[0].id,
    })
    setPayment({
      cardNumber: '',
      nameOnCard: '',
      expiry: '',
      cvv: '',
    })
    onFlowComplete()
  }

  const activeStepIdx = Math.min(stepIndex(step), STEPS.length - 2)
  const showBack = step !== 'review' && step !== 'success'

  return (
    <div
      className="checkout-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !processing) handleDismiss()
      }}
    >
      <div
        className="checkout-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
      >
        <header className="checkout-modal-header">
          <div>
            <h2 id="checkout-title">Checkout</h2>
            <p className="checkout-subtitle">Mock flow · no real charges</p>
            {isDevCheckout ? (
              <p className="checkout-dev-hint">
                Dev: contact, schedule, and card are pre-filled for testing.
              </p>
            ) : null}
          </div>
          {isDevCheckout ? (
            <button
              type="button"
              className="btn ghost checkout-fill-demo"
              onClick={fillDemoData}
              disabled={processing}
            >
              Refill demo
            </button>
          ) : null}
          <button
            type="button"
            className="checkout-close"
            onClick={handleDismiss}
            disabled={processing}
            aria-label="Close checkout"
          >
            ×
          </button>
        </header>

        <nav className="checkout-stepper" aria-label="Checkout progress">
          {STEPS.filter((s) => s.id !== 'success').map((s, idx) => (
            <span
              key={s.id}
              className={
                idx === activeStepIdx
                  ? 'checkout-step active'
                  : idx < activeStepIdx
                    ? 'checkout-step done'
                    : 'checkout-step'
              }
            >
              <span className="checkout-step-num">{idx + 1}</span>
              {s.label}
            </span>
          ))}
        </nav>

        <div className="checkout-body">
          {step === 'review' && (
            <>
              <p className="checkout-lead">
                Confirm your pack and rental total before continuing.
              </p>
              <ul className="checkout-lines">
                {lines.map(({ puppy, days, lineCents }) => (
                  <li key={puppy.id}>
                    <span>
                      <strong>{puppy.name}</strong>
                      <span className="checkout-meta">
                        {' '}
                        · {days} {days === 1 ? 'day' : 'days'} @{' '}
                        {formatMoney(puppy.priceCentsPerDay)}/day
                      </span>
                    </span>
                    <span>{formatMoney(lineCents)}</span>
                  </li>
                ))}
              </ul>
              <div className="checkout-summary-row">
                <span>Estimated total</span>
                <strong>{formatMoney(estimatedTotalCents)}</strong>
              </div>
              <p className="checkout-hint">
                Need to edit days? Close and adjust your pack on the page.
              </p>
            </>
          )}

          {step === 'contact' && (
            <div className="checkout-form">
              <label className="checkout-field">
                <span>Full name</span>
                <input
                  type="text"
                  name="fullName"
                  autoComplete="name"
                  value={contact.fullName}
                  onChange={(e) =>
                    setContact((c) => ({ ...c, fullName: e.target.value }))
                  }
                  placeholder="Jamie Rivera"
                />
              </label>
              <label className="checkout-field">
                <span>Email</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={contact.email}
                  onChange={(e) =>
                    setContact((c) => ({ ...c, email: e.target.value }))
                  }
                  placeholder="jamie@example.com"
                />
              </label>
              <label className="checkout-field">
                <span>Phone</span>
                <input
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  value={contact.phone}
                  onChange={(e) =>
                    setContact((c) => ({ ...c, phone: e.target.value }))
                  }
                  placeholder="(555) 010-4242"
                />
              </label>
              <label className="checkout-field">
                <span>Notes for handlers (optional)</span>
                <textarea
                  name="notes"
                  rows={3}
                  value={contact.notes}
                  onChange={(e) =>
                    setContact((c) => ({ ...c, notes: e.target.value }))
                  }
                  placeholder="Allergies, kids’ ages, favorite toys…"
                />
              </label>
            </div>
          )}

          {step === 'schedule' && (
            <div className="checkout-form">
              <label className="checkout-field">
                <span>First play day</span>
                <input
                  type="date"
                  name="playDate"
                  value={schedule.playDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) =>
                    setSchedule((s) => ({ ...s, playDate: e.target.value }))
                  }
                />
              </label>
              <fieldset className="checkout-fieldset">
                <legend>Pickup location</legend>
                {PICKUP_LOCATIONS.map((loc) => (
                  <label key={loc.id} className="checkout-radio">
                    <input
                      type="radio"
                      name="location"
                      value={loc.id}
                      checked={schedule.locationId === loc.id}
                      onChange={() => {
                        setSchedule((s) => ({ ...s, locationId: loc.id }))
                        setPaymentError(null)
                      }}
                    />
                    {loc.label}
                  </label>
                ))}
              </fieldset>
              {isDevCheckout ? (
                <p className="checkout-hint checkout-bug-hint">
                  Demo bug: choose <strong>Westside meetup</strong> and pay — a
                  payment error is sent to Sentry. Other locations succeed.
                </p>
              ) : null}
            </div>
          )}

          {step === 'payment' && (
            <div className="checkout-form">
              {paymentError ? (
                <p className="checkout-payment-error" role="alert">
                  {paymentError}
                </p>
              ) : null}
              <p className="checkout-lead">
                Use any fake card — this app never sends payment data to Sentry
                or a gateway.
              </p>
              <label className="checkout-field">
                <span>Card number</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={payment.cardNumber}
                  onChange={(e) =>
                    setPayment((p) => ({ ...p, cardNumber: e.target.value }))
                  }
                  placeholder="4242 4242 4242 4242"
                />
              </label>
              <label className="checkout-field">
                <span>Name on card</span>
                <input
                  type="text"
                  autoComplete="cc-name"
                  value={payment.nameOnCard}
                  onChange={(e) =>
                    setPayment((p) => ({ ...p, nameOnCard: e.target.value }))
                  }
                  placeholder="Jamie Rivera"
                />
              </label>
              <div className="checkout-field-row">
                <label className="checkout-field">
                  <span>Expires</span>
                  <input
                    type="text"
                    autoComplete="cc-exp"
                    value={payment.expiry}
                    onChange={(e) =>
                      setPayment((p) => ({ ...p, expiry: e.target.value }))
                    }
                    placeholder="MM/YY"
                  />
                </label>
                <label className="checkout-field">
                  <span>CVV</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={payment.cvv}
                    onChange={(e) =>
                      setPayment((p) => ({ ...p, cvv: e.target.value }))
                    }
                    placeholder="123"
                  />
                </label>
              </div>
              <div className="checkout-summary-row muted">
                <span>Amount due</span>
                <strong>{formatMoney(estimatedTotalCents)}</strong>
              </div>
            </div>
          )}

          {step === 'success' && orderId && (
            <div className="checkout-success">
              <p className="checkout-success-badge" aria-hidden>
                ✓
              </p>
              <h3>You&apos;re booked (demo)</h3>
              <p className="checkout-order-id">
                Confirmation · <strong>{orderId}</strong>
              </p>
              <ul className="checkout-recap">
                <li>
                  <span>Play day</span>
                  <span>{schedule.playDate}</span>
                </li>
                <li>
                  <span>Pickup</span>
                  <span>
                    {
                      PICKUP_LOCATIONS.find((l) => l.id === schedule.locationId)
                        ?.label
                    }
                  </span>
                </li>
                <li>
                  <span>Contact</span>
                  <span>{contact.email}</span>
                </li>
                <li>
                  <span>Total</span>
                  <span>{formatMoney(estimatedTotalCents)}</span>
                </li>
              </ul>
              <p className="checkout-hint">
                A demo event was sent to Sentry with your order id. Card data is
                not included.
              </p>
            </div>
          )}
        </div>

        <footer className="checkout-footer">
          {step === 'success' ? (
            <button
              type="button"
              className="btn primary checkout-footer-primary"
              onClick={handleDone}
            >
              Back to Rent a Pup
            </button>
          ) : (
            <>
              <div className="checkout-footer-left">
                {showBack ? (
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={goBack}
                    disabled={processing}
                  >
                    Back
                  </button>
                ) : null}
              </div>
              <div className="checkout-footer-right">
                {step === 'review' && (
                  <button type="button" className="btn primary" onClick={goNext}>
                    Continue
                  </button>
                )}
                {step === 'contact' && (
                  <button
                    type="button"
                    className="btn primary"
                    onClick={handleContinue}
                    disabled={!validateContact()}
                  >
                    Continue
                  </button>
                )}
                {step === 'schedule' && (
                  <button
                    type="button"
                    className="btn primary"
                    onClick={handleContinue}
                    disabled={!validateSchedule()}
                  >
                    Continue to payment
                  </button>
                )}
                {step === 'payment' && (
                  <button
                    type="button"
                    className="btn primary"
                    onClick={handlePay}
                    disabled={!validatePayment() || processing}
                  >
                    {processing ? 'Processing…' : 'Pay & confirm'}
                  </button>
                )}
              </div>
            </>
          )}
        </footer>
      </div>
    </div>
  )
}
