'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { useAuth } from '@/hooks/use-auth'
import { directus, readItems } from '@/lib/directus'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getStatusLabel, getStatusColor } from '@/lib/permissions'
import { formatDate, getUserName } from '@/lib/utils'
import Link from 'next/link'
import { FileImage, CalendarDays, CheckCircle2, Clock, AlertCircle, TrendingUp } from 'lucide-react'
import type { ArtRequest, PostSchedule } from '@/types'

interface Stats {
  pendingRequests: number
  inReview: number
  approvedThisMonth: number
  scheduledPosts: number
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState<Stats>({ pendingRequests: 0, inReview: 0, approvedThisMonth: 0, scheduledPosts: 0 })
  const [recentRequests, setRecentRequests] = useState<ArtRequest[]>([])
  const [upcomingPosts, setUpcomingPosts] = useState<PostSchedule[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    async function loadData() {
      try {
        const filter: any = user?.role === 'client'
          ? { client_id: { _eq: user.id } }
          : {}

        const [requests, posts] = await Promise.all([
          directus.request(
            readItems('art_requests', {
              filter,
              sort: ['-created_at'],
              limit: 5,
              fields: ['id', 'title', 'status', 'created_at', 'client_id.first_name', 'client_id.last_name', 'deadline'],
            })
          ),
          directus.request(
            readItems('post_schedule', {
              filter: { status: { _in: ['approved', 'pending_approval'] }, scheduled_date: { _gte: new Date().toISOString() } },
              sort: ['scheduled_date'],
              limit: 5,
              fields: ['id', 'scheduled_date', 'platform', 'post_type', 'status', 'request_id.title'],
            })
          ),
        ])

        const allRequests = await directus.request(
          readItems('art_requests', { filter, fields: ['status'] })
        )

        setRecentRequests(requests as ArtRequest[])
        setUpcomingPosts(posts as PostSchedule[])
        setStats({
          pendingRequests: (allRequests as any[]).filter(r => r.status === 'in_progress' || r.status === 'draft').length,
          inReview: (allRequests as any[]).filter(r => r.status === 'in_review' || r.status === 'changes_requested').length,
          approvedThisMonth: (allRequests as any[]).filter(r => r.status === 'approved').length,
          scheduledPosts: (posts as any[]).length,
        })
      } catch {}
      setLoading(false)
    }
    loadData()
  }, [user])

  const statCards = [
    { title: 'Em Produção', value: stats.pendingRequests, icon: Clock, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { title: 'Aguardando Aprovação', value: stats.inReview, icon: AlertCircle, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
    { title: 'Aprovados', value: stats.approvedThisMonth, icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { title: 'Posts Agendados', value: stats.scheduledPosts, icon: TrendingUp, color: 'text-purple-400', bg: 'bg-purple-500/10' },
  ]

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Dashboard" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-foreground">
            Olá, {user?.first_name} 👋
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Aqui está um resumo do que está acontecendo
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
          {statCards.map(card => (
            <Card key={card.title} className="border-border bg-card">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium mb-1">{card.title}</p>
                    <p className="text-3xl font-bold text-foreground">
                      {loading ? '—' : card.value}
                    </p>
                  </div>
                  <div className={`h-10 w-10 rounded-xl ${card.bg} flex items-center justify-center`}>
                    <card.icon className={`h-5 w-5 ${card.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FileImage className="h-4 w-4 text-primary" />
                Pedidos Recentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-12 bg-muted rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : recentRequests.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">Nenhum pedido encontrado</p>
              ) : (
                <div className="space-y-2">
                  {recentRequests.map(req => (
                    <Link
                      key={req.id}
                      href={`/dashboard/requests/${req.id}`}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors group"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                          {req.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatDate(req.created_at)}
                        </p>
                      </div>
                      <Badge className={`text-xs border flex-shrink-0 ml-2 ${getStatusColor(req.status)}`}>
                        {getStatusLabel(req.status)}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
              <Link
                href="/dashboard/requests"
                className="block mt-3 text-xs text-primary hover:underline text-center"
              >
                Ver todos os pedidos →
              </Link>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                Próximas Postagens
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-12 bg-muted rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : upcomingPosts.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">Nenhuma postagem agendada</p>
              ) : (
                <div className="space-y-2">
                  {upcomingPosts.map(post => (
                    <div
                      key={post.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/40"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {(post.request_id as any)?.title || 'Post'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatDate(post.scheduled_date)} · {post.platform} · {post.post_type}
                        </p>
                      </div>
                      <Badge className={`text-xs border flex-shrink-0 ml-2 ${getStatusColor(post.status)}`}>
                        {getStatusLabel(post.status)}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
              <Link
                href="/dashboard/calendar"
                className="block mt-3 text-xs text-primary hover:underline text-center"
              >
                Ver calendário completo →
              </Link>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
