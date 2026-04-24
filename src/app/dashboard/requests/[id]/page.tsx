'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { useAuth } from '@/hooks/use-auth'
import { directus, readItem, readItems, updateItem, createItem, uploadFiles, getFileUrl, getThumbnailUrl } from '@/lib/directus'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getStatusLabel, getStatusColor, canUploadRevision, canApproveArt, canSchedulePost } from '@/lib/permissions'
import { formatDate, getUserName, getUserInitials } from '@/lib/utils'
import { ArrowLeft, Upload, Check, X, Download, Calendar, Loader2, ImageIcon } from 'lucide-react'
import Link from 'next/link'
import type { ArtRequest, ArtRevision, DirectusUser } from '@/types'
import { ScheduleForm } from '@/components/calendar/schedule-form'

export default function RequestDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [request, setRequest] = useState<ArtRequest | null>(null)
  const [revisions, setRevisions] = useState<ArtRevision[]>([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState('')
  const [uploading, setUploading] = useState(false)
  const [acting, setActing] = useState(false)
  const [showSchedule, setShowSchedule] = useState(false)
  const [designers, setDesigners] = useState<DirectusUser[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  async function loadData() {
    try {
      const [req, revs] = await Promise.all([
        directus.request(
          readItem('art_requests', id as string, {
            fields: [
              'id', 'title', 'description', 'status', 'deadline', 'created_at', 'updated_at',
              'client_id.id', 'client_id.first_name', 'client_id.last_name', 'client_id.email',
              'designer_id.id', 'designer_id.first_name', 'designer_id.last_name',
            ],
          })
        ),
        directus.request(
          readItems('art_revisions', {
            filter: { request_id: { _eq: id as string } },
            sort: ['-created_at'],
            fields: [
              'id', 'file', 'version', 'feedback', 'status', 'created_at', 'reviewed_at',
              'uploaded_by.first_name', 'uploaded_by.last_name',
              'reviewed_by.first_name', 'reviewed_by.last_name',
            ],
          })
        ),
      ])
      setRequest(req as ArtRequest)
      setRevisions(revs as ArtRevision[])
    } catch {}
  }

  useEffect(() => {
    if (!user) return
    loadData().finally(() => setLoading(false))
    if (user.role === 'admin') {
      directus.request(
        readItems('directus_users', {
          filter: { role: { name: { _eq: 'Designer' } } },
          fields: ['id', 'first_name', 'last_name'],
        })
      ).then(d => setDesigners(d as DirectusUser[])).catch(() => {})
    }
  }, [user, id])

  async function handleFileUpload(file: File) {
    if (!user || !request) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const uploaded = await directus.request(uploadFiles(formData))
      const fileId = (uploaded as any).id
      const version = revisions.length + 1
      await directus.request(
        createItem('art_revisions', {
          request_id: request.id,
          file: fileId,
          version,
          uploaded_by: user.id,
          status: 'pending',
        })
      )
      await directus.request(updateItem('art_requests', request.id, { status: 'in_review' }))
      await loadData()
    } catch {
      alert('Erro ao fazer upload.')
    } finally {
      setUploading(false)
    }
  }

  async function handleApprove(revisionId: string) {
    if (!user || !request) return
    setActing(true)
    try {
      await directus.request(
        updateItem('art_revisions', revisionId, { status: 'approved', reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      )
      await directus.request(updateItem('art_requests', request.id, { status: 'approved' }))
      await loadData()
    } catch {
      alert('Erro ao aprovar.')
    } finally {
      setActing(false)
    }
  }

  async function handleRequestChanges(revisionId: string) {
    if (!user || !request || !feedback.trim()) return
    setActing(true)
    try {
      await directus.request(
        updateItem('art_revisions', revisionId, {
          status: 'changes_requested',
          feedback: feedback.trim(),
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
      )
      await directus.request(updateItem('art_requests', request.id, { status: 'changes_requested' }))
      setFeedback('')
      await loadData()
    } catch {
      alert('Erro ao solicitar alteração.')
    } finally {
      setActing(false)
    }
  }

  async function handleAssignDesigner(designerId: string) {
    if (!request) return
    try {
      await directus.request(
        updateItem('art_requests', request.id, {
          designer_id: designerId,
          status: 'in_progress',
        })
      )
      await loadData()
    } catch {}
  }

  if (loading) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <Header title="Pedido de Arte" />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </main>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <Header title="Pedido de Arte" />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Pedido não encontrado.</p>
        </main>
      </div>
    )
  }

  const latestRevision = revisions[0]
  const isClient = user?.role === 'client'
  const canUpload = canUploadRevision(user?.role || 'client')
  const canApprove = canApproveArt(user?.role || 'client')
  const canSchedule = canSchedulePost(user?.role || 'client') && request.status === 'approved'

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Pedido de Arte" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Link href="/dashboard/requests">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-semibold truncate">{request.title}</h2>
                <Badge className={`text-xs border flex-shrink-0 ${getStatusColor(request.status)}`}>
                  {getStatusLabel(request.status)}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Criado em {formatDate(request.created_at)}
                {request.deadline && ` · Prazo: ${formatDate(request.deadline)}`}
              </p>
            </div>
            {canSchedule && (
              <Button onClick={() => setShowSchedule(true)} size="sm" className="gap-2 flex-shrink-0">
                <Calendar className="h-4 w-4" />
                Agendar Post
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-5">
              <Card className="border-border bg-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Briefing</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-foreground/90 whitespace-pre-wrap">{request.description}</p>
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm">Histórico de Versões</CardTitle>
                  {canUpload && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => fileRef.current?.click()}
                        disabled={uploading}
                        className="gap-2"
                      >
                        {uploading ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Upload className="h-3 w-3" />
                        )}
                        {uploading ? 'Enviando...' : 'Upload de Arte'}
                      </Button>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*,video/*,.pdf"
                        className="hidden"
                        onChange={e => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                      />
                    </>
                  )}
                </CardHeader>
                <CardContent>
                  {revisions.length === 0 ? (
                    <div className="flex flex-col items-center py-8 text-center">
                      <ImageIcon className="h-10 w-10 text-muted-foreground/40 mb-3" />
                      <p className="text-sm text-muted-foreground">Nenhuma arte enviada ainda</p>
                      {canUpload && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-3 gap-2"
                          onClick={() => fileRef.current?.click()}
                        >
                          <Upload className="h-3 w-3" />
                          Enviar primeira versão
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {revisions.map((rev, idx) => (
                        <div key={rev.id} className="border border-border rounded-xl overflow-hidden">
                          <div className="flex items-center justify-between px-4 py-3 bg-muted/30">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-foreground">Versão {rev.version}</span>
                              <Badge className={`text-xs border ${getStatusColor(rev.status)}`}>
                                {getStatusLabel(rev.status)}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {getUserName(rev.uploaded_by)} · {formatDate(rev.created_at)}
                              </span>
                              <a href={getFileUrl(rev.file)} target="_blank" rel="noopener noreferrer">
                                <Button variant="ghost" size="icon" className="h-7 w-7">
                                  <Download className="h-3 w-3" />
                                </Button>
                              </a>
                            </div>
                          </div>

                          <div className="p-4">
                            <img
                              src={getThumbnailUrl(rev.file, 600, 400)}
                              alt={`Versão ${rev.version}`}
                              className="w-full rounded-lg object-contain max-h-80 bg-muted/20"
                              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                            />

                            {rev.feedback && (
                              <div className="mt-3 p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                                <p className="text-xs font-medium text-orange-400 mb-1">Feedback</p>
                                <p className="text-sm text-foreground/90">{rev.feedback}</p>
                                {rev.reviewed_by && (
                                  <p className="text-xs text-muted-foreground mt-1">
                                    — {getUserName(rev.reviewed_by)} · {rev.reviewed_at && formatDate(rev.reviewed_at)}
                                  </p>
                                )}
                              </div>
                            )}

                            {canApprove && rev.status === 'pending' && idx === 0 && (
                              <div className="mt-4 space-y-3">
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    className="gap-2 flex-1 bg-emerald-600 hover:bg-emerald-700"
                                    onClick={() => handleApprove(rev.id)}
                                    disabled={acting}
                                  >
                                    <Check className="h-4 w-4" />
                                    Aprovar
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="flex-1 gap-2 border-orange-500/40 text-orange-400 hover:bg-orange-500/10"
                                    onClick={() => handleRequestChanges(rev.id)}
                                    disabled={acting || !feedback.trim()}
                                  >
                                    <X className="h-4 w-4" />
                                    Solicitar Alteração
                                  </Button>
                                </div>
                                <Textarea
                                  placeholder="Descreva as alterações necessárias (obrigatório para solicitar revisão)..."
                                  value={feedback}
                                  onChange={e => setFeedback(e.target.value)}
                                  rows={3}
                                  className="bg-input border-border resize-none text-sm"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              <Card className="border-border bg-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Informações</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Cliente</p>
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary">
                        {getUserInitials(request.client_id)}
                      </div>
                      <p className="text-sm text-foreground">{getUserName(request.client_id)}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Designer</p>
                    {user?.role === 'admin' ? (
                      <Select
                        value={(request.designer_id as any)?.id || ''}
                        onValueChange={handleAssignDesigner}
                      >
                        <SelectTrigger className="h-8 text-sm bg-input border-border">
                          <SelectValue placeholder="Atribuir designer" />
                        </SelectTrigger>
                        <SelectContent>
                          {designers.map(d => (
                            <SelectItem key={d.id} value={d.id}>
                              {d.first_name} {d.last_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <p className="text-sm text-foreground">
                        {request.designer_id ? getUserName(request.designer_id) : 'Não atribuído'}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Versões</p>
                    <p className="text-sm text-foreground">{revisions.length}</p>
                  </div>

                  {request.deadline && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Prazo</p>
                      <p className="text-sm text-foreground">{formatDate(request.deadline)}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      {showSchedule && latestRevision && (
        <ScheduleForm
          requestId={request.id}
          revisionId={latestRevision.id}
          onClose={() => setShowSchedule(false)}
          onSuccess={() => { setShowSchedule(false) }}
        />
      )}
    </div>
  )
}
