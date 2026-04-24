import type { UserRole } from '@/types'

export function canManageUsers(role: UserRole) {
  return role === 'admin'
}

export function canAssignDesigner(role: UserRole) {
  return role === 'admin'
}

export function canUploadRevision(role: UserRole) {
  return role === 'admin' || role === 'designer'
}

export function canApproveArt(role: UserRole) {
  return role === 'client' || role === 'admin'
}

export function canSchedulePost(role: UserRole) {
  return role === 'admin' || role === 'designer'
}

export function canApproveSchedule(role: UserRole) {
  return role === 'client' || role === 'admin'
}

export function canViewAllRequests(role: UserRole) {
  return role === 'admin' || role === 'designer'
}

export function getRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    admin: 'Administrador',
    designer: 'Designer',
    client: 'Cliente',
  }
  return labels[role]
}

export function getRoleBadgeColor(role: UserRole): string {
  const colors: Record<UserRole, string> = {
    admin: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    designer: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    client: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  }
  return colors[role]
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: 'Rascunho',
    in_progress: 'Em Produção',
    in_review: 'Aguardando Aprovação',
    changes_requested: 'Revisão Solicitada',
    approved: 'Aprovado',
    pending: 'Pendente',
    pending_approval: 'Aguardando Aprovação',
    posted: 'Publicado',
    failed: 'Falhou',
  }
  return labels[status] || status
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    draft: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
    in_progress: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    in_review: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    changes_requested: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    approved: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    pending_approval: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    posted: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    failed: 'bg-red-500/20 text-red-400 border-red-500/30',
  }
  return colors[status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30'
}
