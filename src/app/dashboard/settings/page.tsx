'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { useAuth } from '@/hooks/use-auth'
import { directus, readItems, createItem, updateItem } from '@/lib/directus'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Share2, Globe, Plus, CheckCircle2, XCircle, Loader2, Link as LinkIcon } from 'lucide-react'
import type { SocialAccount } from '@/types'

export default function SettingsPage() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<SocialAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({
    platform: '',
    account_name: '',
    page_id: '',
    instagram_account_id: '',
    access_token: '',
    token_expires_at: '',
  })

  async function loadAccounts() {
    if (!user) return
    try {
      const filter: any = user.role === 'client'
        ? { client_id: { _eq: user.id } }
        : {}
      const data = await directus.request(
        readItems('social_accounts', {
          filter,
          fields: ['id', 'platform', 'account_name', 'page_id', 'instagram_account_id', 'is_active', 'token_expires_at', 'client_id.first_name', 'client_id.last_name'],
        })
      )
      setAccounts(data as SocialAccount[])
    } catch {}
    setLoading(false)
  }

  useEffect(() => {
    loadAccounts()
  }, [user])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setAdding(true)
    try {
      await directus.request(
        createItem('social_accounts', {
          client_id: user.id,
          platform: form.platform,
          account_name: form.account_name,
          page_id: form.page_id || undefined,
          instagram_account_id: form.instagram_account_id || undefined,
          access_token: form.access_token,
          token_expires_at: form.token_expires_at || undefined,
          is_active: true,
        })
      )
      setShowAdd(false)
      setForm({ platform: '', account_name: '', page_id: '', instagram_account_id: '', access_token: '', token_expires_at: '' })
      await loadAccounts()
    } catch {
      alert('Erro ao conectar conta.')
    } finally {
      setAdding(false)
    }
  }

  async function toggleAccount(id: string, current: boolean) {
    try {
      await directus.request(updateItem('social_accounts', id, { is_active: !current }))
      await loadAccounts()
    } catch {}
  }

  const ICONS: Record<string, React.ElementType> = { instagram: Share2, facebook: Globe }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Configurações" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Configurações</h2>
            <p className="text-sm text-muted-foreground">Gerencie as contas sociais conectadas</p>
          </div>

          <Card className="border-border bg-card">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <LinkIcon className="h-4 w-4 text-primary" />
                Contas Sociais
              </CardTitle>
              {(user?.role === 'client' || user?.role === 'admin') && (
                <Button size="sm" variant="outline" className="gap-2" onClick={() => setShowAdd(true)}>
                  <Plus className="h-3 w-3" />
                  Conectar Conta
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                </div>
              ) : accounts.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <LinkIcon className="h-10 w-10 text-muted-foreground/40 mb-3" />
                  <p className="text-sm text-muted-foreground">Nenhuma conta conectada</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    Conecte suas contas do Instagram e Facebook para publicação automática
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {accounts.map(acc => {
                    const Icon = ICONS[acc.platform] || Instagram
                    return (
                      <div key={acc.id} className="flex items-center gap-4 p-3 rounded-lg bg-muted/40 border border-border">
                        <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                          <Icon className="h-4 w-4 text-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-foreground">{acc.account_name}</p>
                            <Badge variant="outline" className="text-xs capitalize">{acc.platform}</Badge>
                          </div>
                          {acc.page_id && (
                            <p className="text-xs text-muted-foreground mt-0.5">Page ID: {acc.page_id}</p>
                          )}
                          {acc.token_expires_at && (
                            <p className="text-xs text-muted-foreground">
                              Token expira: {new Date(acc.token_expires_at).toLocaleDateString('pt-BR')}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {acc.is_active ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-400" />
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => toggleAccount(acc.id, acc.is_active)}
                          >
                            {acc.is_active ? 'Desativar' : 'Ativar'}
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Integração n8n</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">
                O sistema utiliza n8n para publicação automática. Configure o workflow no n8n para monitorar posts aprovados e publicá-los automaticamente no horário agendado.
              </p>
              <div className="p-3 bg-muted/40 rounded-lg border border-border">
                <p className="text-xs text-muted-foreground mb-1 font-medium">Webhook de callback:</p>
                <code className="text-xs text-primary">{process.env.NEXT_PUBLIC_APP_URL}/api/webhook/n8n</code>
              </div>
              <p className="text-xs text-muted-foreground">
                Configure o n8n para fazer um GET em seu Directus buscando posts com <code className="text-primary">status=approved</code> e <code className="text-primary">scheduled_date &lt;= agora</code>, publicar nas APIs e atualizar o status para <code className="text-primary">posted</code>.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle>Conectar Conta Social</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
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
              <Label>Nome da conta</Label>
              <Input
                placeholder="@suaconta"
                value={form.account_name}
                onChange={e => setForm(f => ({ ...f, account_name: e.target.value }))}
                required
                className="bg-input border-border"
              />
            </div>
            {form.platform === 'facebook' && (
              <div className="space-y-2">
                <Label>Page ID (Facebook)</Label>
                <Input
                  placeholder="ID da página do Facebook"
                  value={form.page_id}
                  onChange={e => setForm(f => ({ ...f, page_id: e.target.value }))}
                  className="bg-input border-border"
                />
              </div>
            )}
            {form.platform === 'instagram' && (
              <div className="space-y-2">
                <Label>Instagram Account ID</Label>
                <Input
                  placeholder="ID da conta do Instagram Business"
                  value={form.instagram_account_id}
                  onChange={e => setForm(f => ({ ...f, instagram_account_id: e.target.value }))}
                  className="bg-input border-border"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label>Access Token</Label>
              <Input
                type="password"
                placeholder="Token de acesso da API"
                value={form.access_token}
                onChange={e => setForm(f => ({ ...f, access_token: e.target.value }))}
                required
                className="bg-input border-border"
              />
            </div>
            <div className="space-y-2">
              <Label>Expiração do Token (opcional)</Label>
              <Input
                type="datetime-local"
                value={form.token_expires_at}
                onChange={e => setForm(f => ({ ...f, token_expires_at: e.target.value }))}
                className="bg-input border-border"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowAdd(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" disabled={adding} className="flex-1">
                {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Conectar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
