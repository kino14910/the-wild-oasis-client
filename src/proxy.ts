import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { env, isSupabaseConfigured } from '@/server/env'

// Origins allowed to call the business API from a browser. The admin dashboard
// is a separate deployment, so it is configured explicitly.
function allowedOrigins(): string[] {
  const configured = (process.env.ADMIN_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)

  return [
    ...configured,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]
}

function applyCors(response: NextResponse, origin: string) {
  response.headers.set('Access-Control-Allow-Origin', origin)
  response.headers.set('Vary', 'Origin')
  response.headers.set(
    'Access-Control-Allow-Methods',
    'GET, POST, PATCH, DELETE, OPTIONS',
  )
  response.headers.set(
    'Access-Control-Allow-Headers',
    'Authorization, Content-Type, Accept',
  )
  response.headers.set('Access-Control-Max-Age', '600')
  return response
}

function handleApiCors(request: NextRequest): NextResponse | null {
  if (!request.nextUrl.pathname.startsWith('/api/')) return null

  const origin = request.headers.get('origin')
  const allowed = origin && allowedOrigins().includes(origin) ? origin : null

  if (request.method === 'OPTIONS') {
    const preflight = new NextResponse(null, { status: 204 })
    return allowed ? applyCors(preflight, allowed) : preflight
  }

  if (!allowed) return null

  const response = NextResponse.next()
  return applyCors(response, allowed)
}

// Refreshes the Supabase session cookie on every request, keeps the guest area
// closed to anonymous visitors and allows the admin origin to call the API.
export async function proxy(request: NextRequest) {
  const corsResponse = handleApiCors(request)
  if (corsResponse) return corsResponse

  if (!isSupabaseConfigured()) {
    return NextResponse.next()
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL!,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const isProtected = request.nextUrl.pathname.startsWith('/account')
  if (!user && isProtected) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }

  return response
}

export const config = {
  matcher: ['/account/:path*', '/api/:path*'],
}
