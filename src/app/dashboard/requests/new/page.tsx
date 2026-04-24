'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { useAuth } from '@/hooks/use-auth'
import { directus, createItem, readItems } from '@/lib/directus'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import type { DirectusUser } from '@/types'

export default function NewRequestPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [clients, setClients] = useState<DirectusUser[]>([])
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    deadline: '',
    client_id: '',
  })

  useEffect(() => {
    if (user?.role === 'admin') {
      directus.request(
        readItems('directus_users', {
          filter: { role: { name: { _eq: 'Cliente' } } },
          fields: ['id', 'first_name', 'last_name', 'email'],
        })
      ).then(data => setClients(data as DirectusUser[])).catch(() => {})
    }
  }, [user])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setLoading(true)
    try {
      const payload: any = {
        title: form.title,
        description: form.description,
        status: 'draft',
        client_id: user.role === 'client' ? user.id : form.client_id,
      }
      if (form.deadline) payload.deadline = form.deadline
      await directus.request(createItem('art_requests', payload))
      router.push('/dashboard/requests')
    } catch {
      alert('Erro ao criar pedido. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Novo Pedido" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Link href="/dashboard/requests">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h2 className="text-lg font-semibold">Novo Pedido de Arte</h2>
              <p className="text-sm text-muted-foreground">Descreva o que você precisa</p>
            </div>
          </div>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base">Detalhes do Pedido</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                {user?.role === 'admin' && (
                  <div className="space-y-2">
                    <Label>Cliente</Label>
                    <Select value={form.client_id} onValueChange={v => setForm(f => ({ ...f, client_id: v }))}>
                      <SelectTrigger className="bg-input border-border">
                        <SelectValue placeholder="Selecione o cliente" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map(c => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.first_name} {c.last_name} ({c.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="title">Título do pedido *</Label>
                  <Input
                    id="title"
                    placeholder="Ex: Banner para campanha de verão"
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    required
                    className="bg-input border-border"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Descrição e briefing *</Label>
                  <Textarea
                    id="description"
                    placeholder="Descreva detalhadamente o que precisa: cores, estilo, texto, referências, tamanhos..."
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    required
                    rows={6}
                    className="bg-input border-border resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="deadline">Prazo (opcional)</Label>
                  <Input
                    id="deadline"
                    type="datetime-local"
                    value={form.deadline}
                    onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                    className="bg-input border-border"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Link href="/dashboard/requests" className="flex-1">
                    <Button type="button" variant="outline" className="w-full">
                      Cancelar
                    </Button>
                  </Link>
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      'Enviar Pedido'
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
