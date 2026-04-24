'use server'

import { cookies } from 'next/headers'
import { directus, readMe } from './directus'
import type { AuthUser, LoginCredentials, UserRole } from '@/types'

const ROLE_MAP: Record<string, UserRole> = {
  Administrator: 'admin',
  Designer: 'designer',
  Cliente: 'client',
}

export async function login(credentials: LoginCredentials): Promise<{ success: boolean; error?: string }> {
  try {
    await directus.login(credentials.email, credentials.password)
    return { success: true }
  } catch {
    return { success: false, error: 'Email ou senha inválidos.' }
  }
}

export async function logout(): Promise<void> {
  try {
    await directus.logout()
  } catch {
    // ignore logout errors
  }
  const cookieStore = await cookies()
  cookieStore.delete('directus_session_token')
}

export async function getMe(): Promise<AuthUser | null> {
  try {
    const user = await directus.request(
      readMe({ fields: ['id', 'email', 'first_name', 'last_name', 'avatar', 'role.name'] })
    )

    if (!user) return null

    const roleName = (user as any).role?.name || ''
    const role: UserRole = ROLE_MAP[roleName] || 'client'

    return {
      id: user.id as string,
      email: user.email as string,
      first_name: user.first_name as string,
      last_name: user.last_name as string,
      avatar: user.avatar as string | undefined,
      role,
    }
  } catch {
    return null
  }
}
