export function Spinner({ className }: { className?: string }) {
  return (
    <div
      role='status'
      aria-label='Loading'
      className={className ?? 'spinner'}
    />
  )
}

export function SpinnerMini() {
  return <div role='status' aria-label='Loading' className='spinner-mini' />
}
