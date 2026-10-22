import { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

function supabaseHost() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!url) return 'nauibeinvgmfuyoneeno.supabase.co'
  try {
    return new URL(url).hostname
  } catch {
    return 'nauibeinvgmfuyoneeno.supabase.co'
  }
}

const nextConfig: NextConfig = {
  // The workspace contains several lockfiles; pin the root so module
  // resolution stays inside this app.
  turbopack: {
    root: process.cwd(),
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: supabaseHost(),
        port: '',
        pathname: '/storage/v1/object/public/cabin-images/**',
      },
    ],
  },
}

const withNextIntl = createNextIntlPlugin()
export default withNextIntl(nextConfig)
