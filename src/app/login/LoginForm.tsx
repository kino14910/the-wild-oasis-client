'use client'

import { useActionState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import {
  signInWithGoogle,
  signInWithPassword,
  signUpWithPassword,
  type AuthFormState,
} from '@/server/auth/actions'
import { isSupabaseConfigured } from '@/server/env'

export default function LoginForm() {
  const t = useTranslations('Login')
  const searchParams = useSearchParams()
  const next = searchParams.get('next') ?? '/account/reservations'

  const [signInState, signInAction, signInPending] = useActionState<
    AuthFormState,
    FormData
  >(signInWithPassword, null)
  const [signUpState, signUpAction, signUpPending] = useActionState<
    AuthFormState,
    FormData
  >(signUpWithPassword, null)

  if (!isSupabaseConfigured()) {
    return (
      <p role='alert' className='text-red-400'>
        {t('configError')}
      </p>
    )
  }

  return (
    <div className='w-full max-w-md space-y-10'>
      <section className='space-y-4'>
        <h2 className='text-2xl font-semibold text-accent-400'>{t('subtitle')}</h2>
        <form action={signInAction} className='space-y-4'>
          <div className='space-y-2'>
            <Label htmlFor='signin-email'>{t('email')}</Label>
            <Input
              id='signin-email'
              name='email'
              type='email'
              autoComplete='email'
              required
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='signin-password'>{t('password')}</Label>
            <Input
              id='signin-password'
              name='password'
              type='password'
              autoComplete='current-password'
              required
            />
          </div>
          <input type='hidden' name='next' value={next} />
          {signInState?.error && (
            <p role='alert' className='text-sm text-red-400'>
              {signInState.error}
            </p>
          )}
          <Button type='submit' disabled={signInPending} className='w-full'>
            {signInPending && <Loader2 className='animate-spin' aria-hidden />}
            {t('signIn')}
          </Button>
        </form>
      </section>

      <div className='flex items-center gap-4 text-primary-400 text-sm uppercase'>
        <span className='h-px flex-1 bg-primary-700' aria-hidden />
        {t('or')}
        <span className='h-px flex-1 bg-primary-700' aria-hidden />
      </div>

      <form action={signInWithGoogle}>
        <Button type='submit' variant='outline' className='w-full'>
          {t('google')}
        </Button>
      </form>

      <section className='space-y-4'>
        <h2 className='text-2xl font-semibold text-accent-400'>
          {t('signupSubtitle')}
        </h2>
        <form action={signUpAction} className='space-y-4'>
          <div className='space-y-2'>
            <Label htmlFor='signup-name'>{t('fullName')}</Label>
            <Input
              id='signup-name'
              name='fullName'
              type='text'
              autoComplete='name'
              required
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='signup-email'>{t('email')}</Label>
            <Input
              id='signup-email'
              name='email'
              type='email'
              autoComplete='email'
              required
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='signup-password'>{t('password')}</Label>
            <Input
              id='signup-password'
              name='password'
              type='password'
              autoComplete='new-password'
              minLength={8}
              required
            />
          </div>
          {signUpState?.error && (
            <p role='alert' className='text-sm text-red-400'>
              {signUpState.error}
            </p>
          )}
          <Button type='submit' variant='outline' disabled={signUpPending} className='w-full'>
            {signUpPending && <Loader2 className='animate-spin' aria-hidden />}
            {t('signUp')}
          </Button>
        </form>
      </section>
    </div>
  )
}
