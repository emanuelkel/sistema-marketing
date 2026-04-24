'use client'

import { useState, useEffect, useCallback } from 'react'
import { directus, readItems, updateItem } from '@/lib/directus'
import type { Notification } from '@/types'

export function useNotifications(userId: string | undefined) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  const fetch = useCallback(async () => {
    if (!userId) return
    try {
      const data = await directus.request(
        readItems('notifications', {
          filter: { user_id: { _eq: userId } },
          sort: ['-created_at'],
          limit: 20,
        })
      )
      setNotifications(data as Notification[])
      setUnreadCount((data as Notification[]).filter(n => !n.read).length)
    } catch {}
  }, [userId])

  useEffect(() => {
    fetch()
    const interval = setInterval(fetch, 30000)
    return () => clearInterval(interval)
  }, [fetch])

  async function markAsRead(id: string) {
    try {
      await directus.request(updateItem('notifications', id, { read: true }))
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch {}
  }

  async function markAllAsRead() {
    const unread = notifications.filter(n => !n.read)
    await Promise.all(unread.map(n => markAsRead(n.id)))
  }

  return { notifications, unreadCount, markAsRead, markAllAsRead, refresh: fetch }
}
