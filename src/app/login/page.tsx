import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import LoginForm from './LoginForm'
import { getCurrentProfile } from '@/server/auth/session'

export const metadata: Metadata = {
  title: 'Login',
}

export default async function LoginPage() {
  const t = await getTranslations('Login')
  const profile = await getCurrentProfile()
  if (profile) redirect('/account/reservations')

  return (
    <div className='flex flex-col items-center gap-8'>
      <h1 className='text-4xl font-semibold text-accent-400'>{t('title')}</h1>
      <LoginForm />
    </div>
  )
}
