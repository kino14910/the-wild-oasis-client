import { describe, expect, it } from 'vitest'
import {
  assertActionAllowed,
  assertTransition,
  canTransition,
  isCancellable,
  targetStatusOf,
} from '@/modules/bookings/state'
import { ConflictError } from '@/lib/errors'

describe('booking state machine', () => {
  it('allows the happy path', () => {
    expect(canTransition('pending', 'confirmed')).toBe(true)
    expect(canTransition('confirmed', 'checked_in')).toBe(true)
    expect(canTransition('checked_in', 'checked_out')).toBe(true)
  })

  it('allows cancelling from pending and confirmed', () => {
    expect(canTransition('pending', 'cancelled')).toBe(true)
    expect(canTransition('confirmed', 'cancelled')).toBe(true)
  })

  it('blocks every transition out of terminal states', () => {
    for (const status of ['checked_out', 'cancelled'] as const) {
      for (const target of [
        'pending',
        'confirmed',
        'checked_in',
        'checked_out',
        'cancelled',
      ] as const) {
        if (status === target) continue
        expect(canTransition(status, target)).toBe(false)
      }
    }
  })

  it('blocks skipping states', () => {
    expect(canTransition('pending', 'checked_in')).toBe(false)
    expect(canTransition('pending', 'checked_out')).toBe(false)
    expect(canTransition('confirmed', 'checked_out')).toBe(false)
    expect(canTransition('checked_in', 'cancelled')).toBe(false)
  })

  it('treats a no-op transition as allowed', () => {
    expect(() => assertTransition('pending', 'pending')).not.toThrow()
  })

  it('throws a conflict error for illegal transitions', () => {
    expect(() => assertTransition('pending', 'checked_in')).toThrow(ConflictError)
  })

  it('maps actions to target statuses', () => {
    expect(targetStatusOf('confirm')).toBe('confirmed')
    expect(targetStatusOf('check_in')).toBe('checked_in')
    expect(targetStatusOf('check_out')).toBe('checked_out')
    expect(targetStatusOf('cancel')).toBe('cancelled')
  })

  it('validates actions against the current status', () => {
    expect(() => assertActionAllowed('pending', 'confirm')).not.toThrow()
    expect(() => assertActionAllowed('pending', 'check_in')).toThrow(ConflictError)
    expect(() => assertActionAllowed('checked_out', 'cancel')).toThrow(ConflictError)
  })

  it('reports cancellability', () => {
    expect(isCancellable('pending')).toBe(true)
    expect(isCancellable('confirmed')).toBe(true)
    expect(isCancellable('checked_in')).toBe(false)
    expect(isCancellable('checked_out')).toBe(false)
    expect(isCancellable('cancelled')).toBe(false)
  })
})
