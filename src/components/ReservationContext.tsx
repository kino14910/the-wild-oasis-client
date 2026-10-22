'use client'

import { createContext, useContext, useState } from 'react'

export type DateRange = { from: Date | undefined; to?: Date | undefined }

type ReservationContextValue = {
  range: DateRange
  setRange: (range: DateRange) => void
  resetRange: () => void
}

const ReservationContext = createContext<ReservationContextValue | null>(null)

const initialState: DateRange = { from: undefined, to: undefined }
export function ReservationProvider({ children }: { children: React.ReactNode }) {
  const [range, setRange] = useState<DateRange>(initialState)
  const resetRange = () => setRange(initialState)

  return (
    <ReservationContext.Provider value={{ range, setRange, resetRange }}>
      {children}
    </ReservationContext.Provider>
  )
}

export function useReservation() {
  const context = useContext(ReservationContext)
  if (!context) {
    throw new Error('useReservation must be used within a ReservationProvider')
  }
  return context
}
