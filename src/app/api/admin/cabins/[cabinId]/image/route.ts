import { jsonBadRequest, jsonOk } from '@/server/http/api'
import { adminRoute } from '@/server/http/guards'
import { getCabinForAdmin, updateCabin } from '@/modules/cabins/service'
import { env, CABIN_IMAGE_BUCKET, storagePublicUrl } from '@/server/env'

export const dynamic = 'force-dynamic'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
])

function fileExtension(fileName: string) {
  const parts = fileName.split('.')
  return parts.length > 1 ? parts.at(-1)!.toLowerCase() : ''
}

export const POST = adminRoute(async (request, { params }) => {
  const id = Number(params.cabinId)
  if (!Number.isInteger(id) || id <= 0) {
    return jsonBadRequest('Invalid cabin id')
  }

  const formData = await request.formData()
  const file = formData.get('image')
  if (!(file instanceof File)) {
    return jsonBadRequest('An image file is required')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return jsonBadRequest('Image must be smaller than 5MB')
  }

  const extension =
    ALLOWED_TYPES.get(file.type) ??
    (fileExtension(file.name) && ['jpg', 'jpeg', 'png', 'webp'].includes(fileExtension(file.name))
      ? fileExtension(file.name)
      : null)
  if (!extension) {
    return jsonBadRequest('Only JPEG, PNG and WebP images are allowed')
  }

  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return jsonBadRequest('Storage is not configured on this deployment')
  }

  const { createClient } = await import('@supabase/supabase-js')
  const storage = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  )

  const cabin = await getCabinForAdmin(id)
  const objectName = `cabin-${id}-${Date.now()}.${extension}`

  const { error: uploadError } = await storage.storage
    .from(CABIN_IMAGE_BUCKET)
    .upload(objectName, file, { contentType: file.type, upsert: false })
  if (uploadError) {
    return jsonBadRequest(uploadError.message)
  }

  const previousName = cabin.image?.split('/').at(-1)
  const updated = await updateCabin(id, {
    image: storagePublicUrl(objectName),
  })

  if (previousName && previousName !== objectName) {
    await storage.storage.from(CABIN_IMAGE_BUCKET).remove([previousName])
  }

  return jsonOk(updated)
})

export const DELETE = adminRoute(async (_request, { params }) => {
  const id = Number(params.cabinId)
  if (!Number.isInteger(id) || id <= 0) {
    return jsonBadRequest('Invalid cabin id')
  }

  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return jsonBadRequest('Storage is not configured on this deployment')
  }

  const { createClient } = await import('@supabase/supabase-js')
  const storage = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  )

  const cabin = await getCabinForAdmin(id)
  if (cabin.image) {
    const objectName = cabin.image.split('/').at(-1)
    if (objectName) {
      await storage.storage.from(CABIN_IMAGE_BUCKET).remove([objectName])
    }
  }

  const updated = await updateCabin(id, { image: null })
  return jsonOk(updated)
})
