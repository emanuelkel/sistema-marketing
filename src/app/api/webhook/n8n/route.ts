import { NextRequest, NextResponse } from 'next/server'
import { createDirectus, rest, staticToken, updateItem } from '@directus/sdk'
import type { DirectusSchema } from '@/types'

const directusAdmin = createDirectus<DirectusSchema>(process.env.NEXT_PUBLIC_DIRECTUS_URL!)
  .with(staticToken(process.env.DIRECTUS_ADMIN_TOKEN!))
  .with(rest())

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-webhook-secret')
  if (secret !== process.env.N8N_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { post_id, status, platform_post_id, error_message } = body

    if (!post_id || !status) {
      return NextResponse.json({ error: 'Missing post_id or status' }, { status: 400 })
    }

    const updatePayload: any = { status }
    if (platform_post_id) {
      if (body.platform === 'instagram') updatePayload.post_id_instagram = platform_post_id
      if (body.platform === 'facebook') updatePayload.post_id_facebook = platform_post_id
    }

    await directusAdmin.request(updateItem('post_schedule', post_id, updatePayload))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
