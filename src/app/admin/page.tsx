'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import type { Project, ProjectImage, Hotspot, UserProfile } from '@/lib/types'
import { STATUS_LABELS, STATUS_COLORS } from '@/lib/types'
import StatusBadge from '@/components/ui/StatusBadge'

type Tab = 'projects' | 'images' | 'hotspots' | 'users' | 'sheets'

export default function AdminPage() {
  const { isAdmin, loading: authLoading, user } = useAuth()
  const router = useRouter()
  const supabase = createClient()
  const [tab, setTab] = useState<Tab>('projects')

  // Data
  const [projects, setProjects] = useState<Project[]>([])
  const [allImages, setAllImages] = useState<ProjectImage[]>([])
  const [allHotspots, setAllHotspots] = useState<Hotspot[]>([])
  const [users, setUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)

  // Google Sheets config
  const [sheetId, setSheetId] = useState('')
  const [sheetSyncing, setSheetSyncing] = useState(false)
  const [sheetMsg, setSheetMsg] = useState('')

  useEffect(() => {
    if (authLoading) return
    if (!isAdmin) {
      router.push('/dashboard')
      return
    }

    const load = async () => {
      const [{ data: p }, { data: i }, { data: h }, { data: u }] = await Promise.all([
        supabase.from('projects').select('*').order('created_at', { ascending: false }),
        supabase.from('images').select('*').order('created_at', { ascending: false }),
        supabase.from('hotspots').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      ])
      setProjects(p ?? [])
      setAllImages(i ?? [])
      setAllHotspots(h ?? [])
      setUsers(u ?? [])
      setLoading(false)
    }
    load()
  }, [authLoading, isAdmin, router, supabase])

  const toggleUserRole = async (userId: string, currentRole: string) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin'
    await supabase.from('profiles').update({ role: newRole }).eq('id', userId)
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole as 'admin' | 'user' } : u)))
  }

  const syncGoogleSheets = async () => {
    if (!sheetId.trim()) {
      setSheetMsg('Insira o ID da planilha.')
      return
    }
    setSheetSyncing(true)
    setSheetMsg('')

    try {
      const res = await fetch(`/api/sheets/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spreadsheetId: sheetId.trim() }),
      })
      const data = await res.json()
      if (data.success) {
        setSheetMsg(`Sincronizado! ${data.updated} registros atualizados.`)
      } else {
        setSheetMsg(`Erro: ${data.error}`)
      }
    } catch {
      setSheetMsg('Erro de conexão com a API.')
    }
    setSheetSyncing(false)
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink">
        <div className="text-wave animate-pulse font-display text-2xl">Carregando...</div>
      </div>
    )
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'projects', label: 'Projetos' },
    { key: 'images', label: 'Imagens' },
    { key: 'hotspots', label: 'Hotspots' },
    { key: 'users', label: 'Usuários' },
    { key: 'sheets', label: 'Google Sheets' },
  ]

  return (
    <div className="min-h-screen bg-ink">
      {/* Header */}
      <header className="border-b border-ink3 bg-ink2/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push('/dashboard')} className="text-sand/50 hover:text-wave transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-sand">Painel Administrativo</h1>
              <p className="text-sand/40 text-xs font-body">Gerenciar sistema completo</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-ink2 rounded-xl p-1 w-fit">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-lg text-sm font-body font-medium transition-all ${
                tab === t.key
                  ? 'bg-ocean text-white'
                  : 'text-sand/50 hover:text-sand hover:bg-ink3'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Projects tab */}
        {tab === 'projects' && (
          <div className="bg-ink2 rounded-xl border border-ink3 overflow-hidden">
            <div className="p-4 border-b border-ink3 flex items-center justify-between">
              <h2 className="font-display text-lg text-sand">{projects.length} Projetos</h2>
            </div>
            <table className="w-full text-sm font-body">
              <thead>
                <tr className="text-sand/50 text-xs uppercase tracking-wider border-b border-ink3">
                  <th className="text-left px-4 py-3">Nome</th>
                  <th className="text-left px-4 py-3">Imagens</th>
                  <th className="text-left px-4 py-3">Hotspots</th>
                  <th className="text-left px-4 py-3">Criado</th>
                  <th className="px-4 py-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id} className="border-b border-ink3/50 text-sand/80 hover:bg-ink3/20">
                    <td className="px-4 py-3 font-medium">{p.name}</td>
                    <td className="px-4 py-3 text-sand/50">
                      {allImages.filter((i) => i.project_id === p.id).length}
                    </td>
                    <td className="px-4 py-3 text-sand/50">
                      {allHotspots.filter((h) => h.project_id === p.id).length}
                    </td>
                    <td className="px-4 py-3 text-sand/40">
                      {new Date(p.created_at).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => router.push(`/dashboard/${p.id}`)}
                        className="text-wave hover:text-wave2 text-xs font-medium transition-colors"
                      >
                        Abrir Editor
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Images tab */}
        {tab === 'images' && (
          <div className="bg-ink2 rounded-xl border border-ink3 overflow-hidden">
            <div className="p-4 border-b border-ink3">
              <h2 className="font-display text-lg text-sand">{allImages.length} Imagens</h2>
            </div>
            <table className="w-full text-sm font-body">
              <thead>
                <tr className="text-sand/50 text-xs uppercase tracking-wider border-b border-ink3">
                  <th className="text-left px-4 py-3">Nome</th>
                  <th className="text-left px-4 py-3">Tipo</th>
                  <th className="text-left px-4 py-3">Projeto</th>
                  <th className="text-left px-4 py-3">Hotspots</th>
                </tr>
              </thead>
              <tbody>
                {allImages.map((img) => {
                  const proj = projects.find((p) => p.id === img.project_id)
                  return (
                    <tr key={img.id} className="border-b border-ink3/50 text-sand/80 hover:bg-ink3/20">
                      <td className="px-4 py-3 font-medium">{img.name}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          img.image_type === 'panorama' ? 'bg-wave/15 text-wave' : 'bg-gold/15 text-gold'
                        }`}>
                          {img.image_type === 'panorama' ? '360°' : 'Planta'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sand/50">{proj?.name ?? '—'}</td>
                      <td className="px-4 py-3 text-sand/50">
                        {allHotspots.filter((h) => h.image_id === img.id).length}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Hotspots tab */}
        {tab === 'hotspots' && (
          <div className="bg-ink2 rounded-xl border border-ink3 overflow-hidden">
            <div className="p-4 border-b border-ink3">
              <h2 className="font-display text-lg text-sand">{allHotspots.length} Hotspots</h2>
            </div>
            <table className="w-full text-sm font-body">
              <thead>
                <tr className="text-sand/50 text-xs uppercase tracking-wider border-b border-ink3">
                  <th className="text-left px-4 py-3">Título</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Capacidade</th>
                  <th className="text-left px-4 py-3">Valor</th>
                  <th className="text-left px-4 py-3">Projeto</th>
                </tr>
              </thead>
              <tbody>
                {allHotspots.map((h) => {
                  const proj = projects.find((p) => p.id === h.project_id)
                  return (
                    <tr key={h.id} className="border-b border-ink3/50 text-sand/80 hover:bg-ink3/20">
                      <td className="px-4 py-3 font-medium">{h.title}</td>
                      <td className="px-4 py-3"><StatusBadge status={h.status} /></td>
                      <td className="px-4 py-3 text-sand/50">{h.capacity || '—'}</td>
                      <td className="px-4 py-3 text-sand/50">{h.price || '—'}</td>
                      <td className="px-4 py-3 text-sand/50">{proj?.name ?? '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Users tab */}
        {tab === 'users' && (
          <div className="bg-ink2 rounded-xl border border-ink3 overflow-hidden">
            <div className="p-4 border-b border-ink3">
              <h2 className="font-display text-lg text-sand">{users.length} Usuários</h2>
            </div>
            <table className="w-full text-sm font-body">
              <thead>
                <tr className="text-sand/50 text-xs uppercase tracking-wider border-b border-ink3">
                  <th className="text-left px-4 py-3">Email</th>
                  <th className="text-left px-4 py-3">Perfil</th>
                  <th className="text-left px-4 py-3">Desde</th>
                  <th className="px-4 py-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-ink3/50 text-sand/80 hover:bg-ink3/20">
                    <td className="px-4 py-3">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        u.role === 'admin' ? 'bg-wave/15 text-wave' : 'bg-sand/10 text-sand/60'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sand/40">
                      {new Date(u.created_at).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => toggleUserRole(u.id, u.role)}
                        disabled={u.id === user?.id}
                        className="text-xs font-medium text-wave hover:text-wave2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        {u.role === 'admin' ? 'Tornar Usuário' : 'Tornar Admin'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Google Sheets tab */}
        {tab === 'sheets' && (
          <div className="bg-ink2 rounded-xl border border-ink3 p-6 max-w-2xl">
            <h2 className="font-display text-xl text-sand mb-4">Integração Google Sheets</h2>
            <p className="text-sand/50 text-sm font-body mb-6 leading-relaxed">
              Conecte uma planilha Google Sheets para sincronizar dados de projetos, unidades e status.
              A planilha deve ter abas &ldquo;Projetos&rdquo; e &ldquo;Unidades&rdquo; com as colunas correspondentes.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs text-sand/60 mb-1.5 font-body">
                  ID da Planilha (Google Sheets)
                </label>
                <input
                  type="text"
                  value={sheetId}
                  onChange={(e) => setSheetId(e.target.value)}
                  placeholder="Ex: 1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms"
                  className="w-full bg-ink3 border border-ink3 rounded-lg px-4 py-3 text-sand placeholder-sand/20 focus:outline-none focus:border-wave transition-colors font-body text-sm"
                />
                <p className="text-sand/30 text-xs mt-1 font-body">
                  Encontre na URL da planilha: docs.google.com/spreadsheets/d/<strong>ID_AQUI</strong>/edit
                </p>
              </div>

              <div className="bg-ink3/50 rounded-lg p-4">
                <h4 className="text-sand/70 text-sm font-body font-medium mb-2">Formato esperado da planilha:</h4>
                <div className="text-sand/40 text-xs font-body space-y-1">
                  <p><strong>Aba &ldquo;Unidades&rdquo;:</strong> titulo | status | andar | area | capacidade | valor | vista | descricao | projeto</p>
                  <p><strong>Status válidos:</strong> disponivel, reservado, vendido, personalizado</p>
                </div>
              </div>

              <button
                onClick={syncGoogleSheets}
                disabled={sheetSyncing}
                className="bg-ocean hover:bg-wave text-white px-6 py-2.5 rounded-lg font-body font-semibold transition-colors disabled:opacity-50"
              >
                {sheetSyncing ? 'Sincronizando...' : 'Sincronizar Agora'}
              </button>

              {sheetMsg && (
                <p className={`text-sm font-body ${sheetMsg.startsWith('Erro') ? 'text-coral' : 'text-mint'}`}>
                  {sheetMsg}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
