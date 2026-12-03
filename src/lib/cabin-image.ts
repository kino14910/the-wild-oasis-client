export const CABIN_PLACEHOLDER_IMAGE = '/cabin-placeholder.svg'

// Next's image optimizer aborts remote fetches after 7s. Supabase Storage can
// exceed that on some networks, so use the copies shipped in /public for the
// seeded cabin photos. Other URLs (e.g. uploaded images) stay untouched.
const REMOTE_CABIN_IMAGE =
  /^https?:\/\/[^/]+\/storage\/v1\/object\/public\/cabin-images\/(cabin-\d{3}\.jpe?g)(?:[?#].*)?$/i

export function cabinImage(image: string | null | undefined): string {
  if (!image) return CABIN_PLACEHOLDER_IMAGE
  const local = REMOTE_CABIN_IMAGE.exec(image)
  return local ? `/cabins/${local[1]}` : image
}
