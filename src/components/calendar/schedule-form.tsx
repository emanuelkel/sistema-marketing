'use client'

import { useState } from 'react'
import { directus, createItem } from '@/lib/directus'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Loader2, CalendarDays } from 'lucide-react'

interface ScheduleFormProps {
  requestId: string
  revisionId: string
  onClose: () => void
  onSuccess: () => void
}

export function ScheduleForm({ requestId, revisionId, onClose, onSuccess }: ScheduleFormProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    scheduled_date: '',
    post_type: '',
    platform: '',
    caption: '',
    hashtags: '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setLoading(true)
    try {
      await directus.request(
        createItem('post_schedule', {
          request_id: requestId,
          revision_id: revisionId,
          scheduled_date: form.scheduled_date,
          post_type: form.post_type,
          platform: form.platform,
          caption: form.caption,
          hashtags: form.hashtags,
          status: 'pending_approval',
          created_by: user.id,
        })
      )
      onSuccess()
    } catch {
      alert('Erro ao agendar post.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" />
            Agendar Postagem
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Plataforma</Label>
              <Select value={form.platform} onValueChange={v => setForm(f => ({ ...f, platform: v }))}>
                <SelectTrigger className="bg-input border-border">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="facebook">Facebook</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Tipo de Post</Label>
              <Select value={form.post_type} onValueChange={v => setForm(f => ({ ...f, post_type: v }))}>
                <SelectTrigger className="bg-input border-border">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="feed">Feed</SelectItem>
                  <SelectItem value="reels">Reels</SelectItem>
                  <SelectItem value="stories">Stories</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Data e hora de publicação</Label>
            <Input
              type="datetime-local"
              value={form.scheduled_date}
              onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))}
              required
              className="bg-input border-border"
              min={new Date().toISOString().slice(0, 16)}
            />
          </div>

          <div className="space-y-2">
            <Label>Legenda</Label>
            <Textarea
              placeholder="Texto que será publicado junto com a imagem..."
              value={form.caption}
              onChange={e => setForm(f => ({ ...f, caption: e.target.value }))}
              rows={4}
              className="bg-input border-border resize-none text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label>Hashtags (opcional)</Label>
            <Input
              placeholder="#marketing #socialmedia #agencia"
              value={form.hashtags}
              onChange={e => setForm(f => ({ ...f, hashtags: e.target.value }))}
              className="bg-input border-border"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={loading || !form.scheduled_date || !form.platform || !form.post_type}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Agendando...
                </>
              ) : (
                'Agendar para Aprovação'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
