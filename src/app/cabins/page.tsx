import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'
import CabinCard from '@/components/CabinCard'
import Filter from '@/components/Filter'
import { Spinner } from '@/components/ui/spinner'
import { listCabins } from '@/modules/cabins/service'

async function CabinResults({ filter }: { filter: string }) {
  const minCapacity =
    filter === 'all' ? undefined : Number.parseInt(filter, 10) || undefined
  const cabins = await listCabins({ minCapacity })

  if (cabins.length === 0) {
    return (
      <p className='text-primary-300 text-lg'>
        No cabins match this capacity filter.
      </p>
    )
  }

  return (
    <ul className='grid gap-8 sm:grid-cols-2 lg:grid-cols-3'>
      {cabins.map((cabin) => (
        <li key={cabin.id}>
          <CabinCard cabin={cabin} />
        </li>
      ))}
    </ul>
  )
}

export default async function CabinsPage({
  searchParams,
}: {
  searchParams: Promise<{ capacity?: string }>
}) {
  const { capacity } = await searchParams
  const filter = capacity ?? 'all'
  const t = await getTranslations('Cabins')

  return (
    <div>
      <h1 className='text-4xl mb-5 text-accent-400 font-medium'>
        {t('header')}
      </h1>
      <p className='text-primary-200 text-lg mb-10 max-w-3xl'>
        {t('description')}
      </p>

      <div className='flex justify-end mb-8'>
        <Filter />
      </div>

      <Suspense key={filter} fallback={<Spinner />}>
        <CabinResults filter={filter} />
      </Suspense>
    </div>
  )
}
