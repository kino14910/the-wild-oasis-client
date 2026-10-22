import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import UpdateProfileForm from '@/components/UpdateProfileForm'
import { getCurrentProfile } from '@/server/auth/session'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Profile',
}

export default async function ProfilePage() {
  const profile = await getCurrentProfile()
  if (!profile) return null

  const t = await getTranslations('Account')

  return (
    <div>
      <h2 className='font-semibold text-2xl text-accent-400 mb-4'>
        {t('updateProfile')}
      </h2>
      <p className='text-lg mb-8 text-primary-200'>{t('profileDescription')}</p>
      <UpdateProfileForm profile={profile} />
    </div>
  )
}
