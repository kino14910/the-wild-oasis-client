export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={className ?? 'h-4 w-full animate-pulse rounded-sm bg-primary-800'}
    />
  )
}
