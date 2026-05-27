import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useProfile } from '../context/ProfileContext'
import { formatMoney } from '../lib/storage'

export function ProfilePage() {
  const {
    profile,
    orders,
    isSignedIn,
    signIn,
    signOut,
    updateProfile,
  } = useProfile()

  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editNotes, setEditNotes] = useState('')

  function handleSignIn(e: React.FormEvent) {
    e.preventDefault()
    if (!email.includes('@')) return
    signIn(email, displayName)
    setEmail('')
    setDisplayName('')
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    updateProfile({
      displayName: editName,
      phone: editPhone,
      notes: editNotes,
    })
  }

  function startEditing() {
    if (!profile) return
    setEditName(profile.displayName)
    setEditPhone(profile.phone)
    setEditNotes(profile.notes)
  }

  return (
    <div className="profile-page">
      <h1>Your profile</h1>
      <p className="profile-lead">
        Mock account — no password. Data stays in your browser (localStorage).
        Sign in to attach orders and user context in Sentry.
      </p>

      {!isSignedIn ? (
        <form className="profile-card" onSubmit={handleSignIn}>
          <h2>Sign in (demo)</h2>
          <label className="profile-field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jamie@example.com"
              required
            />
          </label>
          <label className="profile-field">
            <span>Display name</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Jamie Rivera"
            />
          </label>
          <button type="submit" className="btn primary">
            Sign in
          </button>
        </form>
      ) : (
        <>
          <div className="profile-card">
            <div className="profile-card-header">
              <h2>{profile?.displayName}</h2>
              <button type="button" className="btn ghost" onClick={signOut}>
                Sign out
              </button>
            </div>
            <p className="profile-meta">{profile?.email}</p>
            <p className="profile-meta">
              Member since{' '}
              {profile?.signedInAt
                ? new Date(profile.signedInAt).toLocaleDateString()
                : '—'}
            </p>
          </div>

          <form
            className="profile-card"
            onSubmit={handleSaveProfile}
            onFocus={startEditing}
          >
            <h2>Contact details</h2>
            <label className="profile-field">
              <span>Display name</span>
              <input
                type="text"
                value={editName || profile?.displayName || ''}
                onChange={(e) => setEditName(e.target.value)}
                onFocus={startEditing}
              />
            </label>
            <label className="profile-field">
              <span>Phone</span>
              <input
                type="tel"
                value={editPhone || profile?.phone || ''}
                onChange={(e) => setEditPhone(e.target.value)}
                onFocus={startEditing}
              />
            </label>
            <label className="profile-field">
              <span>Notes</span>
              <textarea
                rows={3}
                value={editNotes || profile?.notes || ''}
                onChange={(e) => setEditNotes(e.target.value)}
                onFocus={startEditing}
                placeholder="Allergies, kids’ ages, favorite toys…"
              />
            </label>
            <button type="submit" className="btn primary">
              Save profile
            </button>
          </form>
        </>
      )}

      <section className="profile-orders" aria-labelledby="orders-heading">
        <h2 id="orders-heading">Order history</h2>
        {orders.length === 0 ? (
          <p className="profile-empty">
            No orders yet.{' '}
            <Link to="/">Book a pup</Link> to see history here.
          </p>
        ) : (
          <ul className="order-list">
            {orders.map((order) => (
              <li key={order.id} className="order-card">
                <div className="order-card-header">
                  <strong>{order.id}</strong>
                  <span>{formatMoney(order.totalCents)}</span>
                </div>
                <p className="order-meta">
                  {order.playDate} · {order.locationLabel}
                </p>
                <p className="order-meta">
                  Placed {new Date(order.placedAt).toLocaleString()}
                </p>
                <ul className="order-lines">
                  {order.lines.map((line) => (
                    <li key={line.puppyId}>
                      {line.puppyName} · {line.days}{' '}
                      {line.days === 1 ? 'day' : 'days'} ·{' '}
                      {formatMoney(line.lineCents)}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
