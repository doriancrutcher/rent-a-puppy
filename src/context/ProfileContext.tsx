import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import * as Sentry from '@sentry/react'
import { syncSentryUser } from '../lib/sentryUser'
import {
  STORAGE_KEYS,
  loadJson,
  saveJson,
  type Order,
  type UserProfile,
} from '../lib/storage'

type ProfileContextValue = {
  profile: UserProfile | null
  orders: Order[]
  isSignedIn: boolean
  signIn: (email: string, displayName: string) => void
  signOut: () => void
  updateProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'notes'>>) => void
  addOrder: (order: Order) => void
  mergeContactFromCheckout: (contact: {
    fullName: string
    email: string
    phone: string
    notes: string
  }) => void
}

const ProfileContext = createContext<ProfileContextValue | null>(null)

function profileIdFromEmail(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(() =>
    loadJson(STORAGE_KEYS.profile, null),
  )
  const [orders, setOrders] = useState<Order[]>(() =>
    loadJson(STORAGE_KEYS.orders, []),
  )

  const persistProfile = useCallback((next: UserProfile | null) => {
    setProfile(next)
    if (next) saveJson(STORAGE_KEYS.profile, next)
    else localStorage.removeItem(STORAGE_KEYS.profile)
    syncSentryUser(next)
  }, [])

  const persistOrders = useCallback((next: Order[]) => {
    setOrders(next)
    saveJson(STORAGE_KEYS.orders, next)
  }, [])

  const signIn = useCallback(
    (email: string, displayName: string) => {
      const trimmedEmail = email.trim()
      const next: UserProfile = {
        id: profileIdFromEmail(trimmedEmail),
        email: trimmedEmail,
        displayName: displayName.trim() || trimmedEmail.split('@')[0],
        phone: profile?.phone ?? '',
        notes: profile?.notes ?? '',
        signedInAt: new Date().toISOString(),
      }
      persistProfile(next)
      Sentry.addBreadcrumb({
        category: 'auth',
        message: 'profile_signed_in',
        level: 'info',
      })
    },
    [persistProfile, profile?.notes, profile?.phone],
  )

  const signOut = useCallback(() => {
    persistProfile(null)
    Sentry.addBreadcrumb({
      category: 'auth',
      message: 'profile_signed_out',
      level: 'info',
    })
  }, [persistProfile])

  const updateProfile = useCallback(
    (patch: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'notes'>>) => {
      if (!profile) return
      const next = { ...profile, ...patch }
      persistProfile(next)
      Sentry.addBreadcrumb({
        category: 'profile',
        message: 'profile_updated',
        level: 'info',
      })
    },
    [persistProfile, profile],
  )

  const addOrder = useCallback(
    (order: Order) => {
      persistOrders([order, ...orders])
      Sentry.addBreadcrumb({
        category: 'orders',
        message: 'order_saved',
        level: 'info',
        data: { orderId: order.id },
      })
    },
    [orders, persistOrders],
  )

  const mergeContactFromCheckout = useCallback(
    (contact: {
      fullName: string
      email: string
      phone: string
      notes: string
    }) => {
      const email = contact.email.trim()
      if (!email.includes('@')) return

      if (profile) {
        const next: UserProfile = {
          ...profile,
          displayName: profile.displayName || contact.fullName.trim(),
          phone: profile.phone || contact.phone.trim(),
          notes: profile.notes || contact.notes.trim(),
        }
        if (
          next.displayName !== profile.displayName ||
          next.phone !== profile.phone ||
          next.notes !== profile.notes
        ) {
          persistProfile(next)
        }
        return
      }

      const next: UserProfile = {
        id: profileIdFromEmail(email),
        email,
        displayName: contact.fullName.trim() || email.split('@')[0],
        phone: contact.phone.trim(),
        notes: contact.notes.trim(),
        signedInAt: new Date().toISOString(),
      }
      persistProfile(next)
    },
    [persistProfile, profile],
  )

  useEffect(() => {
    syncSentryUser(profile)
  }, [profile])

  const value = useMemo(
    () => ({
      profile,
      orders,
      isSignedIn: profile !== null,
      signIn,
      signOut,
      updateProfile,
      addOrder,
      mergeContactFromCheckout,
    }),
    [
      profile,
      orders,
      signIn,
      signOut,
      updateProfile,
      addOrder,
      mergeContactFromCheckout,
    ],
  )

  return (
    <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
  )
}

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext)
  if (!ctx) {
    throw new Error('useProfile must be used within ProfileProvider')
  }
  return ctx
}
