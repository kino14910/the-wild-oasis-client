import type { Metadata } from 'next'
import { Josefin_Sans } from 'next/font/google'
import { cookies } from 'next/headers'
import { NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import Header from '@/components/Header'
import { ReservationProvider } from '@/components/ReservationContext'
import '../styles/globals.css'

const josefin = Josefin_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-display',
})

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Layout')

  return {
    title: {
      template: `%s / ${t('siteName')}`,
      default: `${t('welcome')} / ${t('siteName')}`,
    },
    description: t('description'),
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const store = await cookies()
  const locale = store.get('locale')?.value || 'zh'

  return (
    <html lang={locale} className={josefin.variable}>
      <body className='antialiased bg-primary-950 text-primary-100 min-h-screen flex flex-col'>
        <NextIntlClientProvider>
          <Header />
          <div className='flex-1 px-4 sm:px-8 py-8 sm:py-12 grid'>
            <main className='max-w-7xl mx-auto w-full'>
              <ReservationProvider>{children}</ReservationProvider>
            </main>
          </div>
          <footer className='border-t border-primary-800 px-4 sm:px-8 py-6 text-sm text-primary-400'>
            <div className='max-w-7xl mx-auto flex flex-col sm:flex-row gap-2 justify-between'>
              <p>© {new Date().getFullYear()} The Wild Oasis</p>
              <p>Italian Dolomites · Family-run since 1962</p>
            </div>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
