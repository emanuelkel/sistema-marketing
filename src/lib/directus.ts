import {
  createDirectus,
  rest,
  authentication,
  readItems,
  readItem,
  createItem,
  updateItem,
  deleteItem,
  readMe,
  uploadFiles,
} from '@directus/sdk'
import type { DirectusSchema } from '@/types'

const DIRECTUS_URL = process.env.NEXT_PUBLIC_DIRECTUS_URL || 'http://localhost:8055'

export const directus = createDirectus<DirectusSchema>(DIRECTUS_URL)
  .with(authentication('cookie', { credentials: 'include' }))
  .with(rest({ credentials: 'include' }))

export function getFileUrl(fileId: string) {
  return `${DIRECTUS_URL}/assets/${fileId}`
}

export function getThumbnailUrl(fileId: string, width = 400, height = 400) {
  return `${DIRECTUS_URL}/assets/${fileId}?width=${width}&height=${height}&fit=cover`
}

export {
  readItems,
  readItem,
  createItem,
  updateItem,
  deleteItem,
  readMe,
  uploadFiles,
}
