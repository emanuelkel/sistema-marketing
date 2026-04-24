import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  return format(new Date(date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
}

export function formatDateShort(date: string | Date): string {
  return format(new Date(date), 'dd/MM/yyyy', { locale: ptBR })
}

export function formatRelative(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: ptBR })
}

export function getUserName(user: any): string {
  if (!user) return 'Desconhecido'
  if (typeof user === 'string') return user
  return `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email || 'Desconhecido'
}

export function getUserInitials(user: any): string {
  if (!user) return '?'
  if (typeof user === 'string') return user.charAt(0).toUpperCase()
  const first = user.first_name?.charAt(0) || ''
  const last = user.last_name?.charAt(0) || ''
  return (first + last).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?'
}
