'use client'

import { useState, useEffect } from 'react'
import { directus, readMe } from '@/lib/directus'
import type { AuthUser, UserRole } from '@/types'

const ROLE_MAP: Record<string, UserRole> = {
  Administrator: 'admin',
  Designer: 'designer',
  Cliente: 'client',
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchUser() {
      try {
        const me = await directus.request(
          readMe({ fields: ['id', 'email', 'first_name', 'last_name', 'avatar', 'role.name'] })
        )

        const roleName = (me as any).role?.name || ''
        const role: UserRole = ROLE_MAP[roleName] || 'client'

        setUser({
          id: me.id as string,
          email: me.email as string,
          first_name: me.first_name as string,
          last_name: me.last_name as string,
          avatar: me.avatar as string | undefined,
          role,
        })
      } catch {
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    fetchUser()
  }, [])

  async function logout() {
    try {
      await directus.logout()
    } catch {}
    window.location.href = '/login'
  }

  return { user, loading, logout }
}
