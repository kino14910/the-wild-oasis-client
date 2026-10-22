import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import CabinDetail from '@/components/Cabin'
import Reservation from '@/components/Reservation'
import { Spinner } from '@/components/ui/spinner'
import { getCabin } from '@/modules/cabins/service'
import { getSettings } from '@/modules/bookings/service'
import { NotFoundError } from '@/lib/errors'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ cabinId: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cabinId } = await params
  try {
    const cabin = await getCabin(Number(cabinId))
    return { title: `Cabin ${cabin.name}` }
  } catch {
    return { title: 'Cabin' }
  }
}

export default async function CabinPage({ params }: Props) {
  const { cabinId } = await params
  const id = Number(cabinId)
  if (!Number.isInteger(id) || id <= 0) notFound()

  const t = await getTranslations('Reservation')

  let cabin
  try {
    cabin = await getCabin(id)
  } catch (error) {
    if (error instanceof NotFoundError) notFound()
    throw error
  }

  const settings = await getSettings()

  return (
    <div className='max-w-6xl mx-auto'>
      <CabinDetail cabin={cabin} />

      <div>
        <Suspense fallback={<Spinner />}>
          <Reservation cabin={cabin} settings={settings} />
        </Suspense>
      </div>
    </div>
  )
}
