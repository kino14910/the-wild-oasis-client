import { NextResponse } from 'next/server'
import { isAppError, ValidationError } from '@/lib/errors'
import { ZodError } from 'zod'

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, init)
}

export function jsonBadRequest(message: string) {
  return NextResponse.json(
    { error: { code: 'VALIDATION_ERROR', message } },
    { status: 422 },
  )
}

export function jsonError(error: unknown) {
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {}
    for (const issue of error.issues) {
      const key = issue.path.join('.') || '_'
      fields[key] = issue.message
    }
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          fields,
        },
      },
      { status: 422 },
    )
  }

  if (error instanceof ValidationError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          fields: error.fields,
        },
      },
      { status: error.status },
    )
  }

  if (isAppError(error)) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status },
    )
  }

  console.error('Unhandled API error', error)
  return NextResponse.json(
    { error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error' } },
    { status: 500 },
  )
}

export function parseWith<T>(schema: {
  safeParse: (input: unknown) =>
    | { success: true; data: T }
    | { success: false; error: ZodError }
  },
  input: unknown,
): T {
  const result = schema.safeParse(input)
  if (!result.success) throw result.error
  return result.data
}
