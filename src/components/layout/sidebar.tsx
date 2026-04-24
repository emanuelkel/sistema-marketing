'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { getRoleLabel } from '@/lib/permissions'
import type { AuthUser } from '@/types'
import {
  LayoutDashboard,
  FileImage,
  CalendarDays,
  Users,
  Settings,
  Megaphone,
  LogOut,
} from 'lucide-react'
import { directus } from '@/lib/directus'

interface NavItem {
  href: string
  icon: React.ElementType
  label: string
  roles?: string[]
}

const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/dashboard/requests', icon: FileImage, label: 'Pedidos de Arte' },
  { href: '/dashboard/calendar', icon: CalendarDays, label: 'Calendário' },
  { href: '/dashboard/users', icon: Users, label: 'Usuários', roles: ['admin'] },
  { href: '/dashboard/settings', icon: Settings, label: 'Configurações' },
]

interface SidebarProps {
  user: AuthUser
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname()

  const visibleItems = NAV_ITEMS.filter(
    item => !item.roles || item.roles.includes(user.role)
  )

  async function handleLogout() {
    try { await directus.logout() } catch {}
    window.location.href = '/login'
  }

  return (
    <aside className="flex h-screen w-64 flex-col bg-sidebar border-r border-sidebar-border">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-sidebar-border">
        <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
          <Megaphone className="h-4 w-4 text-primary" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">Sistema Marketing</p>
          <p className="text-xs text-muted-foreground truncate">Agência Digital</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {visibleItems.map(item => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary border border-primary/20'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
              )}
            >
              <item.icon className="h-4 w-4 flex-shrink-0" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="px-3 py-4 border-t border-sidebar-border space-y-1">
        <div className="px-3 py-2 rounded-lg bg-sidebar-accent">
          <p className="text-xs font-medium text-foreground truncate">
            {user.first_name} {user.last_name}
          </p>
          <p className="text-xs text-muted-foreground truncate">{getRoleLabel(user.role)}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </div>
    </aside>
  )
}
