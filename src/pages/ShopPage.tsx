import { useEffect, useMemo, useState } from 'react'
import * as Sentry from '@sentry/react'
import { CheckoutFlow } from '../components/CheckoutFlow'
import { usePackSummary } from '../context/PackSummaryContext'
import { useProfile } from '../context/ProfileContext'
import { PUPPIES, type Puppy } from '../data/puppies'
import { formatMoney } from '../lib/storage'

export function ShopPage() {
  const [pack, setPack] = useState<Record<string, number>>({})
  const [toast, setToast] = useState<string | null>(null)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const { setPackDays } = usePackSummary()
  const { addOrder, mergeContactFromCheckout } = useProfile()

  const puppyDays = useMemo(
    () => Object.values(pack).reduce((a, b) => a + b, 0),
    [pack],
  )

  useEffect(() => {
    setPackDays(puppyDays)
  }, [puppyDays, setPackDays])

  const estimatedTotalCents = useMemo(() => {
    return PUPPIES.reduce((sum, p) => {
      const days = pack[p.id] ?? 0
      return sum + p.priceCentsPerDay * days
    }, 0)
  }, [pack])

  function addToPack(puppy: Puppy) {
    setPack((prev) => ({
      ...prev,
      [puppy.id]: (prev[puppy.id] ?? 0) + 1,
    }))
    setToast(`${puppy.name} added to your pack`)
    window.setTimeout(() => setToast(null), 2200)
    Sentry.addBreadcrumb({
      category: 'pack',
      message: 'add_to_pack',
      level: 'info',
      data: { puppyId: puppy.id, name: puppy.name },
    })
  }

  function updateDays(id: string, delta: number) {
    setPack((prev) => {
      const next = { ...prev }
      const days = (next[id] ?? 0) + delta
      if (days <= 0) delete next[id]
      else next[id] = days
      return next
    })
  }

  function openCheckout() {
    if (puppyDays === 0) return
    Sentry.addBreadcrumb({
      category: 'checkout',
      message: 'checkout_opened',
      level: 'info',
    })
    setCheckoutOpen(true)
  }

  return (
    <>
      {checkoutOpen ? (
        <CheckoutFlow
          onDismiss={() => setCheckoutOpen(false)}
          onFlowComplete={() => {
            setCheckoutOpen(false)
            setPack({})
          }}
          puppies={PUPPIES}
          pack={pack}
          onOrderPlaced={(order) => {
            const {
              contactName,
              contactPhone,
              contactNotes,
              ...savedOrder
            } = order
            addOrder(savedOrder)
            mergeContactFromCheckout({
              fullName: contactName,
              email: order.contactEmail,
              phone: contactPhone,
              notes: contactNotes,
            })
            setToast(
              'Booking confirmed (demo). See Sentry for the checkout event.',
            )
            window.setTimeout(() => setToast(null), 2800)
          }}
        />
      ) : null}

      <section className="hero">
        <div className="hero-copy">
          <h1>Rent a pup for the day</h1>
          <p>
            Pick the pups you want to hang out with and add them to your pack.
            Adjust days per puppy, then open checkout for a full mock flow—review,
            your details, schedule, fake payment, and confirmation. Events go to{' '}
            <strong>Sentry</strong> for practice.
          </p>
          <div className="hero-cta">
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                throw new Error('Demo: intentional error for Sentry')
              }}
            >
              Trigger demo error
            </button>
            <a className="btn link" href="#puppies">
              Meet the pups
            </a>
          </div>
        </div>
      </section>

      <section id="puppies" className="catalog">
        <h2 className="section-title">Who&apos;s available</h2>
        <ul className="puppy-grid">
          {PUPPIES.map((puppy) => (
            <li key={puppy.id} className="puppy-card">
              <div className="puppy-image-wrap">
                <img
                  src={puppy.image}
                  alt={puppy.alt}
                  loading="lazy"
                  width={600}
                  height={400}
                />
              </div>
              <div className="puppy-body">
                <h3>{puppy.name}</h3>
                <p className="puppy-tagline">{puppy.tagline}</p>
                <div className="puppy-footer">
                  <span className="price">
                    {formatMoney(puppy.priceCentsPerDay)}
                    <span className="price-unit">/day</span>
                  </span>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => addToPack(puppy)}
                  >
                    Add to pack
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="pack-panel" aria-labelledby="pack-heading">
        <h2 id="pack-heading">Your pack</h2>
        {puppyDays === 0 ? (
          <p className="pack-empty">
            No pups yet — add play days below. You can book more than one pup.
          </p>
        ) : (
          <ul className="pack-lines">
            {PUPPIES.filter((p) => (pack[p.id] ?? 0) > 0).map((p) => (
              <li key={p.id}>
                <span>{p.name}</span>
                <span className="pack-days">
                  <button
                    type="button"
                    aria-label={`Fewer days for ${p.name}`}
                    onClick={() => updateDays(p.id, -1)}
                  >
                    −
                  </button>
                  {pack[p.id]}
                  <button
                    type="button"
                    aria-label={`More days for ${p.name}`}
                    onClick={() => updateDays(p.id, 1)}
                  >
                    +
                  </button>
                  <span className="pack-days-label">days</span>
                </span>
                <span>
                  {formatMoney(p.priceCentsPerDay * (pack[p.id] ?? 0))}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="pack-total">
          <span>Estimated total</span>
          <strong>{formatMoney(estimatedTotalCents)}</strong>
        </div>
        <button
          type="button"
          className="btn primary checkout"
          disabled={puppyDays === 0}
          onClick={openCheckout}
        >
          Checkout
        </button>
      </aside>

      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </>
  )
}
