'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { useAuth } from '@/hooks/use-auth'
import { directus, readItems } from '@/lib/directus'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getStatusLabel, getStatusColor } from '@/lib/permissions'
import { formatDate, getUserName } from '@/lib/utils'
import Link from 'next/link'
import { Plus, Search, FileImage } from 'lucide-react'
import type { ArtRequest, RequestStatus } from '@/types'

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: 'all', label: 'Todos os status' },
  { value: 'draft', label: 'Rascunho' },
  { value: 'in_progress', label: 'Em Produção' },
  { value: 'in_review', label: 'Aguardando Aprovação' },
  { value: 'changes_requested', label: 'Revisão Solicitada' },
  { value: 'approved', label: 'Aprovado' },
]

export default function RequestsPage() {
  const { user } = useAuth()
  const [requests, setRequests] = useState<ArtRequest[]>([])
  const [filtered, setFiltered] = useState<ArtRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    if (!user) return
    async function load() {
      const filter: any = user?.role === 'client' ? { client_id: { _eq: user!.id } } : {}
      try {
        const data = await directus.request(
          readItems('art_requests', {
            filter,
            sort: ['-created_at'],
            fields: [
              'id', 'title', 'description', 'status', 'deadline', 'created_at',
              'client_id.id', 'client_id.first_name', 'client_id.last_name',
              'designer_id.first_name', 'designer_id.last_name',
            ],
          })
        )
        setRequests(data as ArtRequest[])
        setFiltered(data as ArtRequest[])
      } catch {}
      setLoading(false)
    }
    load()
  }, [user])

  useEffect(() => {
    let result = requests
    if (search) {
      result = result.filter(r => r.title.toLowerCase().includes(search.toLowerCase()))
    }
    if (statusFilter !== 'all') {
      result = result.filter(r => r.status === statusFilter)
    }
    setFiltered(result)
  }, [search, statusFilter, requests])

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Pedidos de Arte" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Pedidos de Arte</h2>
            <p className="text-sm text-muted-foreground">
              {filtered.length} pedido{filtered.length !== 1 ? 's' : ''}
            </p>
          </div>
          {(user?.role === 'client' || user?.role === 'admin') && (
            <Link href="/dashboard/requests/new">
              <Button size="sm" className="gap-2">
                <Plus className="h-4 w-4" />
                Novo Pedido
              </Button>
            </Link>
          )}
        </div>

        <div className="flex gap-3 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar pedidos..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 bg-input border-border"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-52 bg-input border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-card rounded-xl border border-border animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FileImage className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <p className="text-sm font-medium text-muted-foreground">Nenhum pedido encontrado</p>
            {user?.role === 'client' && (
              <Link href="/dashboard/requests/new" className="mt-3">
                <Button size="sm" variant="outline">Criar primeiro pedido</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(req => (
              <Link key={req.id} href={`/dashboard/requests/${req.id}`}>
                <div className="flex items-center gap-4 p-4 bg-card rounded-xl border border-border hover:border-primary/40 transition-colors group cursor-pointer">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                    <FileImage className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                        {req.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      {(user?.role === 'admin' || user?.role === 'designer') && (
                        <span className="text-xs text-muted-foreground">
                          Cliente: {getUserName(req.client_id)}
                        </span>
                      )}
                      {req.deadline && (
                        <span className="text-xs text-muted-foreground">
                          Prazo: {formatDate(req.deadline)}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {formatDate(req.created_at)}
                      </span>
                    </div>
                  </div>
                  <Badge className={`text-xs border flex-shrink-0 ${getStatusColor(req.status)}`}>
                    {getStatusLabel(req.status)}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
