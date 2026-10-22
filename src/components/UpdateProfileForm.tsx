'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { FieldError, Input, Label } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { COUNTRIES } from '@/lib/countries'
import { updateProfileAction } from '@/modules/bookings/actions'
import { updateProfileSchema } from '@/modules/shared/schemas'
import type { CurrentProfile } from '@/server/auth/session'

export default function UpdateProfileForm({
  profile,
}: {
  profile: CurrentProfile
}) {
  const t = useTranslations('Profile')
  const tCommon = useTranslations('Common')
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      fullName: profile.fullName,
      nationality: profile.nationality ?? '',
      nationalId: profile.nationalId ?? '',
    },
  })

  async function onSubmit(values: {
    fullName: string
    nationality?: string
    nationalId?: string
  }) {
    setServerError(null)
    const formData = new FormData()
    formData.set('fullName', values.fullName)
    if (values.nationality) formData.set('nationality', values.nationality)
    if (values.nationalId) formData.set('nationalId', values.nationalId)

    const result = await updateProfileAction(null, formData)
    if (result?.error) {
      setServerError(result.error)
      return
    }
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className='space-y-6'>
      <div className='space-y-2'>
        <Label htmlFor='fullName'>{t('fullName')}</Label>
        <Input id='fullName' {...register('fullName')} />
        {errors.fullName && <FieldError message={errors.fullName.message} />}
      </div>

      <div className='space-y-2'>
        <Label htmlFor='nationality'>{t('nationality')}</Label>
        <Select
          id='nationality'
          defaultValue={profile.nationality ?? ''}
          {...register('nationality')}
        >
          <option value=''>{t('selectCountry')}</option>
          {COUNTRIES.map((country) => (
            <option key={country.name} value={country.name}>
              {country.flag} {country.name}
            </option>
          ))}
        </Select>
      </div>

      <div className='space-y-2'>
        <Label htmlFor='nationalId'>{t('nationalId')}</Label>
        <Input
          id='nationalId'
          autoComplete='off'
          {...register('nationalId')}
        />
        <p className='text-sm text-primary-400'>{t('nationalIdHint')}</p>
        {errors.nationalId && <FieldError message={errors.nationalId.message} />}
      </div>

      {serverError && (
        <p role='alert' className='text-sm text-red-400'>
          {serverError}
        </p>
      )}

      <Button type='submit' disabled={isSubmitting}>
        {isSubmitting && <Loader2 className='animate-spin' aria-hidden />}
        {isSubmitting ? tCommon('saving') : tCommon('save')}
      </Button>
    </form>
  )
}
