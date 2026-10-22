import { eachDayOfInterval } from 'date-fns'
import { ValidationError } from '@/lib/errors'

export const CURRENCY = 'USD'

export function toCalendarDate(date: Date): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayInTimezone(timeZone: string): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return formatter.format(new Date())
}

export function parseCalendarDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new ValidationError(`Invalid date: ${value}`)
  const [, year, month, day] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    throw new ValidationError(`Invalid date: ${value}`)
  }
  return date
}

export function nightsBetween(startDate: string, endDate: string): number {
  const start = parseCalendarDate(startDate)
  const end = parseCalendarDate(endDate)
  return Math.round((end.getTime() - start.getTime()) / 86_400_000)
}

export function stayDays(startDate: string, endDate: string): string[] {
  return eachDayOfInterval({
    start: parseCalendarDate(startDate),
    end: parseCalendarDate(endDate),
  }).map(toCalendarDate)
}

export function assertValidStay(
  startDate: string,
  endDate: string,
  options: {
    today: string
    minNights: number
    maxNights: number
  },
): number {
  const nights = nightsBetween(startDate, endDate)
  if (!Number.isFinite(nights) || nights <= 0) {
    throw new ValidationError('Check-out date must be after check-in date')
  }
  if (nights < options.minNights) {
    throw new ValidationError(
      `Stay must be at least ${options.minNights} night(s)`,
    )
  }
  if (nights > options.maxNights) {
    throw new ValidationError(
      `Stay must be at most ${options.maxNights} night(s)`,
    )
  }
  if (startDate < options.today) {
    throw new ValidationError('Check-in date cannot be in the past')
  }
  return nights
}
