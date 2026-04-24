'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { useAuth } from '@/hooks/use-auth'
import { directus, readItems, updateItem } from '@/lib/directus'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { getStatusLabel, getStatusColor, canApproveSchedule } from '@/lib/permissions'
import { formatDate } from '@/lib/utils'
import { Check, Share2, Globe, Film, Layers, BookImage, Loader2 } from 'lucide-react'
import type { PostSchedule } from '@/types'

const PLATFORM_ICONS: Record<string, React.ElementType> = {
  instagram: Share2,
  facebook: Globe,
}

const POST_TYPE_ICONS: Record<string, React.ElementType> = {
  reels: Film,
  stories: Layers,
  feed: BookImage,
}

export default function CalendarPage() {
  const { user } = useAuth()
  const [posts, setPosts] = useState<PostSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState<string | null>(null)

  async function load() {
    if (!user) return
    try {
      const filter: any = user.role === 'client'
        ? { 'request_id.client_id': { _eq: user.id } }
        : {}

      const data = await directus.request(
        readItems('post_schedule', {
          filter,
          sort: ['scheduled_date'],
          fields: [
            'id', 'scheduled_date', 'post_type', 'platform', 'caption', 'hashtags', 'status',
            'approved_at', 'created_at',
            'request_id.id', 'request_id.title',
            'revision_id.file',
            'approved_by.first_name', 'approved_by.last_name',
            'created_by.first_name', 'created_by.last_name',
          ],
        })
      )
      setPosts(data as PostSchedule[])
    } catch {}
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [user])

  async function handleApprove(postId: string) {
    if (!user) return
    setActing(postId)
    try {
      await directus.request(
        updateItem('post_schedule', postId, {
          status: 'approved',
          approved_by: user.id,
          approved_at: new Date().toISOString(),
        })
      )
      await load()
    } catch {
      alert('Erro ao aprovar.')
    } finally {
      setActing(null)
    }
  }

  const pendingApproval = posts.filter(p => p.status === 'pending_approval')
  const approved = posts.filter(p => p.status === 'approved')
  const posted = posts.filter(p => p.status === 'posted')

  const canApprove = canApproveSchedule(user?.role || 'client')

  function PostCard({ post }: { post: PostSchedule }) {
    const PlatformIcon = PLATFORM_ICONS[post.platform] || Instagram
    const TypeIcon = POST_TYPE_ICONS[post.post_type] || BookImage
    const isApproving = acting === post.id

    return (
      <Card className="border-border bg-card hover:border-primary/30 transition-colors">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center">
                <PlatformIcon className="h-3.5 w-3.5 text-foreground" />
              </div>
              <div>
                <p className="text-xs font-medium text-foreground capitalize">{post.platform}</p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <TypeIcon className="h-3 w-3" />
                  <span className="capitalize">{post.post_type}</span>
                </div>
              </div>
            </div>
            <Badge className={`text-xs border ${getStatusColor(post.status)}`}>
              {getStatusLabel(post.status)}
            </Badge>
          </div>

          <p className="text-sm font-medium text-foreground mb-1">
            {(post.request_id as any)?.title || 'Post'}
          </p>
          {post.caption && (
            <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{post.caption}</p>
          )}
          {post.hashtags && (
            <p className="text-xs text-primary/70 mb-2 line-clamp-1">{post.hashtags}</p>
          )}

          <div className="flex items-center justify-between mt-3">
            <p className="text-xs text-muted-foreground">
              {formatDate(post.scheduled_date)}
            </p>
            {canApprove && post.status === 'pending_approval' && (
              <Button
                size="sm"
                className="h-7 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700"
                onClick={() => handleApprove(post.id)}
                disabled={isApproving}
              >
                {isApproving ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Check className="h-3 w-3" />
                )}
                Aprovar
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Calendário de Postagens" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-foreground">Calendário de Postagens</h2>
          <p className="text-sm text-muted-foreground">{posts.length} post{posts.length !== 1 ? 's' : ''} no total</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-muted-foreground text-sm">Nenhum post agendado ainda</p>
          </div>
        ) : (
          <div className="space-y-8">
            {pendingApproval.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-yellow-400 mb-3 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse" />
                  Aguardando Aprovação ({pendingApproval.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pendingApproval.map(post => <PostCard key={post.id} post={post} />)}
                </div>
              </section>
            )}

            {approved.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Agendados — Prontos para Publicar ({approved.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {approved.map(post => <PostCard key={post.id} post={post} />)}
                </div>
              </section>
            )}

            {posted.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-muted-foreground" />
                  Publicados ({posted.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {posted.map(post => <PostCard key={post.id} post={post} />)}
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
