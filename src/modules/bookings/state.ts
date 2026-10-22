import { ConflictError } from '@/lib/errors'

export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'checked_in',
  'checked_out',
  'cancelled',
] as const

export type BookingStatus = (typeof BOOKING_STATUSES)[number]

const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['checked_in', 'cancelled'],
  checked_in: ['checked_out'],
  checked_out: [],
  cancelled: [],
}

export const TERMINAL_STATUSES: BookingStatus[] = ['checked_out', 'cancelled']

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return TRANSITIONS[from].includes(to)
}

export function assertTransition(from: BookingStatus, to: BookingStatus): void {
  if (from === to) return
  if (!canTransition(from, to)) {
    throw new ConflictError(`Illegal booking transition: ${from} -> ${to}`)
  }
}

export type BookingAction = 'confirm' | 'check_in' | 'check_out' | 'cancel'

const ACTION_TARGET: Record<BookingAction, BookingStatus> = {
  confirm: 'confirmed',
  check_in: 'checked_in',
  check_out: 'checked_out',
  cancel: 'cancelled',
}

export function targetStatusOf(action: BookingAction): BookingStatus {
  return ACTION_TARGET[action]
}

export function assertActionAllowed(
  status: BookingStatus,
  action: BookingAction,
): void {
  assertTransition(status, targetStatusOf(action))
}

export function isCancellable(status: BookingStatus): boolean {
  return canTransition(status, 'cancelled')
}
