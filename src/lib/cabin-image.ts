export const CABIN_PLACEHOLDER_IMAGE = '/cabin-placeholder.svg'

export function cabinImage(image: string | null | undefined): string {
  return image && image.length > 0 ? image : CABIN_PLACEHOLDER_IMAGE
}
