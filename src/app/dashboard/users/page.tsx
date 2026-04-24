'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { useAuth } from '@/hooks/use-auth'
import { directus, readItems, createItem, updateItem } from '@/lib/directus'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { getRoleLabel, getRoleBadgeColor } from '@/lib/permissions'
import { getUserInitials } from '@/lib/utils'
import { Plus, Loader2, Users, Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { DirectusUser, UserRole } from '@/types'

const ROLE_NAMES: Record<UserRole, string> = {
  admin: 'Administrator',
  designer: 'Designer',
  client: 'Cliente',
}

export default function UsersPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [users, setUsers] = useState<(DirectusUser & { custom_role: UserRole })[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [creating, setCreating] = useState(false)
  const [roles, setRoles] = useState<{ id: string; name: string }[]>([])
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', password: '', role_id: '' })

  useEffect(() => {
    if (!user) return
    if (user.role !== 'admin') { router.push('/dashboard'); return }
    loadUsers()
    loadRoles()
  }, [user])

  async function loadRoles() {
    try {
      const data = await directus.request(
        readItems('directus_roles', { fields: ['id', 'name'] })
      )
      setRoles(data as { id: string; name: string }[])
    } catch {}
  }

  async function loadUsers() {
    try {
      const data = await directus.request(
        readItems('directus_users', {
          fields: ['id', 'first_name', 'last_name', 'email', 'status', 'role.id', 'role.name'],
          sort: ['first_name'],
        })
      )
      const mapped = (data as any[]).map(u => ({
        ...u,
        custom_role: mapRole(u.role?.name),
      }))
      setUsers(mapped)
    } catch {}
    setLoading(false)
  }

  function mapRole(name: string): UserRole {
    if (name === 'Administrator') return 'admin'
    if (name === 'Designer') return 'designer'
    return 'client'
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    try {
      await directus.request(
        createItem('directus_users', {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          password: form.password,
          role: form.role_id,
          status: 'active',
        } as any)
      )
      setShowCreate(false)
      setForm({ first_name: '', last_name: '', email: '', password: '', role_id: '' })
      await loadUsers()
    } catch {
      alert('Erro ao criar usuário. Verifique se o email já existe.')
    } finally {
      setCreating(false)
    }
  }

  const filtered = users.filter(u =>
    search
      ? `${u.first_name} ${u.last_name} ${u.email}`.toLowerCase().includes(search.toLowerCase())
      : true
  )

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Usuários" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Gerenciar Usuários</h2>
            <p className="text-sm text-muted-foreground">{users.length} usuário{users.length !== 1 ? 's' : ''} cadastrados</p>
          </div>
          <Button size="sm" className="gap-2" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" />
            Novo Usuário
          </Button>
        </div>

        <div className="relative max-w-sm mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar usuários..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 bg-input border-border"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Users className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <p className="text-sm text-muted-foreground">Nenhum usuário encontrado</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(u => (
              <div key={u.id} className="flex items-center gap-4 p-4 bg-card rounded-xl border border-border">
                <Avatar className="h-9 w-9">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                    {getUserInitials(u)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {u.first_name} {u.last_name}
                  </p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={`text-xs border ${getRoleBadgeColor(u.custom_role)}`}>
                    {getRoleLabel(u.custom_role)}
                  </Badge>
                  <Badge variant="outline" className={`text-xs ${u.status === 'active' ? 'text-emerald-400 border-emerald-500/30' : 'text-muted-foreground'}`}>
                    {u.status === 'active' ? 'Ativo' : 'Inativo'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle>Criar Novo Usuário</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nome</Label>
                <Input
                  value={form.first_name}
                  onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))}
                  required
                  className="bg-input border-border"
                />
              </div>
              <div className="space-y-2">
                <Label>Sobrenome</Label>
                <Input
                  value={form.last_name}
                  onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))}
                  className="bg-input border-border"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                required
                className="bg-input border-border"
              />
            </div>
            <div className="space-y-2">
              <Label>Senha</Label>
              <Input
                type="password"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                required
                minLength={8}
                className="bg-input border-border"
              />
            </div>
            <div className="space-y-2">
              <Label>Perfil</Label>
              <Select value={form.role_id} onValueChange={v => setForm(f => ({ ...f, role_id: v }))}>
                <SelectTrigger className="bg-input border-border">
                  <SelectValue placeholder="Selecione o perfil" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map(r => (
                    <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" disabled={creating} className="flex-1">
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Criar Usuário'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
