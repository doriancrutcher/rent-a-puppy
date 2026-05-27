import {
  createContext,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'

type PackSummaryContextValue = {
  packDays: number
  setPackDays: Dispatch<SetStateAction<number>>
}

const PackSummaryContext = createContext<PackSummaryContextValue | null>(null)

export function PackSummaryProvider({ children }: { children: ReactNode }) {
  const [packDays, setPackDays] = useState(0)
  const value = useMemo(
    () => ({ packDays, setPackDays }),
    [packDays],
  )
  return (
    <PackSummaryContext.Provider value={value}>
      {children}
    </PackSummaryContext.Provider>
  )
}

export function usePackSummary(): PackSummaryContextValue {
  const ctx = useContext(PackSummaryContext)
  if (!ctx) {
    throw new Error('usePackSummary must be used within PackSummaryProvider')
  }
  return ctx
}
