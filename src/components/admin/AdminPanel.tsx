'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Project, Unit, ProjectImage, Hotspot, UserProfile, PendingRequest, AppConfig, UnitStatus } from '@/lib/types'
import { STATUS_LABELS, STATUS_COLORS, THEME_NAMES, type ThemeId } from '@/lib/types'
import StatusBadge from '@/components/ui/StatusBadge'

type Tab = 'projects' | 'units' | 'images' | 'floorplans' | 'hotspots' | 'users' | 'pending' | 'config'

interface Props {
  onClose: () => void
}

export default function AdminPanel({ onClose }: Props) {
  const [tab, setTab] = useState<Tab>('projects')
  const supabase = createClient()

  // Data
  const [projects, setProjects] = useState<Project[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [images, setImages] = useState<ProjectImage[]>([])
  const [hotspots, setHotspots] = useState<Hotspot[]>([])
  const [users, setUsers] = useState<UserProfile[]>([])
  const [pendingReqs, setPendingReqs] = useState<PendingRequest[]>([])
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [filterPid, setFilterPid] = useState<string>('')

  // Editing
  const [editProject, setEditProject] = useState<Partial<Project> | null>(null)
  const [editUnit, setEditUnit] = useState<Partial<Unit> | null>(null)

  // CSV
  const [csvText, setCsvText] = useState('')

  const fetchAll = useCallback(async () => {
    const [p, u, i, h, usr, pend, cfg] = await Promise.all([
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('units').select('*').order('name'),
      supabase.from('images').select('*').order('order_index'),
      supabase.from('hotspots').select('*').order('order_index'),
      supabase.from('profiles').select('*').order('created_at'),
      supabase.from('pending').select('*').order('created_at', { ascending: false }),
      supabase.from('config').select('*').eq('id', 1).single(),
    ])
    setProjects(p.data ?? [])
    setUnits(u.data ?? [])
    setImages(i.data ?? [])
    setHotspots(h.data ?? [])
    setUsers(usr.data ?? [])
    setPendingReqs(pend.data ?? [])
    setConfig(cfg.data)
  }, [supabase])

  useEffect(() => { fetchAll() }, [fetchAll])

  const pendingCount = pendingReqs.filter((r) => r.status === 'pending').length

  // Project CRUD
  const saveProject = async () => {
    if (!editProject) return
    if (editProject.id) {
      await supabase.from('projects').update(editProject).eq('id', editProject.id)
    } else {
      const { data: { user } } = await supabase.auth.getUser()
      await supabase.from('projects').insert({ ...editProject, user_id: user?.id })
    }
    setEditProject(null)
    fetchAll()
  }

  const deleteProject = async (id: string) => {
    if (!confirm('Excluir projeto e todos os dados associados?')) return
    await supabase.from('projects').delete().eq('id', id)
    fetchAll()
  }

  // Unit CRUD
  const saveUnit = async () => {
    if (!editUnit) return
    if (editUnit.id) {
      await supabase.from('units').update(editUnit).eq('id', editUnit.id)
    } else {
      await supabase.from('units').insert(editUnit)
    }
    setEditUnit(null)
    fetchAll()
  }

  const deleteUnit = async (id: string) => {
    if (!confirm('Excluir unidade?')) return
    await supabase.from('units').delete().eq('id', id)
    fetchAll()
  }

  // Image upload
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!filterPid || !e.target.files) return
    for (const file of Array.from(e.target.files)) {
      const key = `${filterPid}/${Date.now()}-${file.name}`
      const { error } = await supabase.storage.from('project-images').upload(key, file)
      if (error) { alert('Erro no upload: ' + error.message); continue }
      const { data: { publicUrl } } = supabase.storage.from('project-images').getPublicUrl(key)
      await supabase.from('images').insert({
        project_id: filterPid, name: file.name.replace(/\.[^.]+$/, ''),
        storage_key: key, url: publicUrl, image_type: 'panorama', type: '360ext',
      })
    }
    fetchAll()
  }

  const deleteImage = async (id: string, storageKey: string | null) => {
    if (!confirm('Excluir imagem?')) return
    if (storageKey) await supabase.storage.from('project-images').remove([storageKey])
    await supabase.from('images').delete().eq('id', id)
    fetchAll()
  }

  // User management
  const updateUserRole = async (userId: string, role: string) => {
    await supabase.from('profiles').update({ role }).eq('id', userId)
    fetchAll()
  }

  // Pending approval
  const approvePending = async (req: PendingRequest) => {
    // Create user account
    // Note: In production, use Supabase Admin API or edge function
    await supabase.from('pending').update({ status: 'approved' }).eq('id', req.id)
    fetchAll()
  }

  const rejectPending = async (id: string) => {
    await supabase.from('pending').update({ status: 'rejected' }).eq('id', id)
    fetchAll()
  }

  // Config
  const saveConfig = async () => {
    if (!config) return
    await supabase.from('config').update(config).eq('id', 1)
    fetchAll()
  }

  // CSV Import
  const importCSV = async () => {
    if (!csvText.trim()) return
    const lines = csvText.trim().split('\n')
    const header = lines[0].split(',').map((h) => h.trim().toLowerCase())

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim())
      const row: Record<string, string> = {}
      header.forEach((h, idx) => { row[h] = cols[idx] || '' })

      const proj = projects.find((p) => p.name === row.projeto)
      if (!proj) continue

      const statusMap: Record<string, string> = { disponivel: 'avail', reservado: 'reserv', vendido: 'sold' }

      await supabase.from('units').insert({
        project_id: proj.id,
        name: row.unidade,
        status: statusMap[row.status] || 'avail',
        price: row.valor,
        capacity: row.capacidade,
        area: row.area,
        floor: row.andar,
        description: row.descricao,
      })
    }
    setCsvText('')
    fetchAll()
  }

  // Export
  const exportJSON = () => {
    const data = { projects, units, images, hotspots }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'seazone360-backup.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: 'projects', label: 'Projetos' },
    { id: 'units', label: 'Unidades' },
    { id: 'images', label: 'Imagens 360' },
    { id: 'hotspots', label: 'Hotspots' },
    { id: 'users', label: 'Usuários' },
    { id: 'pending', label: 'Solicitações', badge: pendingCount },
    { id: 'config', label: 'Config' },
  ]

  const filteredUnits = filterPid ? units.filter((u) => u.project_id === filterPid) : units
  const filteredImages = filterPid ? images.filter((i) => i.project_id === filterPid) : images
  const filteredHotspots = filterPid ? hotspots.filter((h) => h.project_id === filterPid) : hotspots

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-4xl h-full overflow-y-auto animate-fadeIn" style={{ background: 'var(--bg)' }}>
        {/* Header */}
        <div className="sticky top-0 z-10 p-4 flex items-center justify-between" style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)' }}>
          <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>Painel Admin</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'var(--bg3)', color: 'var(--text3)' }}>✕</button>
        </div>

        {/* Project filter */}
        <div className="px-4 pt-4">
          <select className="input max-w-xs" value={filterPid} onChange={(e) => setFilterPid(e.target.value)}>
            <option value="">Todos os projetos</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-4 pt-4 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="relative px-3 py-2 rounded-t-lg text-sm font-medium whitespace-nowrap transition-all"
              style={{
                background: tab === t.id ? 'var(--bg2)' : 'transparent',
                color: tab === t.id ? 'var(--wave)' : 'var(--text3)',
                borderBottom: tab === t.id ? '2px solid var(--wave)' : 'none',
              }}
            >
              {t.label}
              {t.badge ? (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] text-white" style={{ background: 'var(--coral)' }}>
                  {t.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="p-4">
          {/* ===== PROJECTS TAB ===== */}
          {tab === 'projects' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold" style={{ color: 'var(--text)' }}>Projetos ({projects.length})</h3>
                <button className="btn-primary text-xs" onClick={() => setEditProject({ name: '', loc: '', status: 'Lançamento' })}>
                  + Novo Projeto
                </button>
              </div>

              {editProject && (
                <div className="card p-4 mb-4 space-y-3">
                  <input className="input" placeholder="Nome" value={editProject.name || ''} onChange={(e) => setEditProject({ ...editProject, name: e.target.value })} />
                  <input className="input" placeholder="Localização" value={editProject.loc || ''} onChange={(e) => setEditProject({ ...editProject, loc: e.target.value })} />
                  <input className="input" placeholder="WhatsApp (só números)" value={editProject.wa || ''} onChange={(e) => setEditProject({ ...editProject, wa: e.target.value })} />
                  <select className="input" value={editProject.status || ''} onChange={(e) => setEditProject({ ...editProject, status: e.target.value })}>
                    <option value="Lançamento">Lançamento</option>
                    <option value="Em Vendas">Em Vendas</option>
                    <option value="Concluído">Concluído</option>
                  </select>
                  <textarea className="input" placeholder="Descrição" rows={2} value={editProject.description || ''} onChange={(e) => setEditProject({ ...editProject, description: e.target.value })} />
                  <input className="input" placeholder="URL da imagem capa" value={editProject.img || ''} onChange={(e) => setEditProject({ ...editProject, img: e.target.value })} />
                  <div className="flex gap-2">
                    <button className="btn-primary text-xs" onClick={saveProject}>Salvar</button>
                    <button className="btn-secondary text-xs" onClick={() => setEditProject(null)}>Cancelar</button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {projects.map((p) => (
                  <div key={p.id} className="card p-3 flex items-center gap-3">
                    <div className="flex-1">
                      <div className="font-medium text-sm" style={{ color: 'var(--text)' }}>{p.name}</div>
                      <div className="text-xs" style={{ color: 'var(--text3)' }}>{p.loc} | {p.status}</div>
                    </div>
                    <span className="text-xs" style={{ color: 'var(--text3)' }}>
                      {units.filter((u) => u.project_id === p.id).length} un.
                    </span>
                    <button className="text-xs px-2 py-1 rounded" style={{ color: 'var(--wave)' }} onClick={() => setEditProject(p)}>Editar</button>
                    <button className="text-xs px-2 py-1 rounded" style={{ color: 'var(--coral)' }} onClick={() => deleteProject(p.id)}>Excluir</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== UNITS TAB ===== */}
          {tab === 'units' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold" style={{ color: 'var(--text)' }}>Unidades ({filteredUnits.length})</h3>
                <div className="flex gap-2">
                  <button className="btn-primary text-xs" onClick={() => setEditUnit({ project_id: filterPid || projects[0]?.id, name: '', status: 'avail' })}>
                    + Nova Unidade
                  </button>
                </div>
              </div>

              {editUnit && (
                <div className="card p-4 mb-4 space-y-3">
                  <select className="input" value={editUnit.project_id || ''} onChange={(e) => setEditUnit({ ...editUnit, project_id: e.target.value })}>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <input className="input" placeholder="Nome (APT 101)" value={editUnit.name || ''} onChange={(e) => setEditUnit({ ...editUnit, name: e.target.value })} />
                  <select className="input" value={editUnit.status || 'avail'} onChange={(e) => setEditUnit({ ...editUnit, status: e.target.value as UnitStatus })}>
                    {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <input className="input" placeholder="Capacidade (6 pessoas)" value={editUnit.capacity || ''} onChange={(e) => setEditUnit({ ...editUnit, capacity: e.target.value })} />
                  <input className="input" placeholder="Valor (R$ 680.000)" value={editUnit.price || ''} onChange={(e) => setEditUnit({ ...editUnit, price: e.target.value })} />
                  <input className="input" placeholder="Área (82 m²)" value={editUnit.area || ''} onChange={(e) => setEditUnit({ ...editUnit, area: e.target.value })} />
                  <input className="input" placeholder="Andar" value={editUnit.floor || ''} onChange={(e) => setEditUnit({ ...editUnit, floor: e.target.value })} />
                  <textarea className="input" placeholder="Descrição" rows={2} value={editUnit.description || ''} onChange={(e) => setEditUnit({ ...editUnit, description: e.target.value })} />
                  <div className="flex gap-2">
                    <button className="btn-primary text-xs" onClick={saveUnit}>Salvar</button>
                    <button className="btn-secondary text-xs" onClick={() => setEditUnit(null)}>Cancelar</button>
                  </div>
                </div>
              )}

              {/* CSV Import */}
              <details className="mb-4">
                <summary className="text-xs cursor-pointer" style={{ color: 'var(--wave)' }}>Importar CSV</summary>
                <div className="mt-2 space-y-2">
                  <textarea className="input text-xs" rows={4} placeholder="projeto,unidade,status,valor,capacidade,area,andar,descricao" value={csvText} onChange={(e) => setCsvText(e.target.value)} />
                  <button className="btn-primary text-xs" onClick={importCSV}>Importar</button>
                </div>
              </details>

              <div className="space-y-2">
                {filteredUnits.map((u) => (
                  <div key={u.id} className="card p-3 flex items-center gap-3">
                    <div className="flex-1">
                      <div className="font-medium text-sm" style={{ color: 'var(--text)' }}>{u.name}</div>
                      <div className="text-xs" style={{ color: 'var(--text3)' }}>{u.floor} | {u.area} | {u.price}</div>
                    </div>
                    <StatusBadge status={u.status} />
                    <button className="text-xs px-2 py-1" style={{ color: 'var(--wave)' }} onClick={() => setEditUnit(u)}>Editar</button>
                    <button className="text-xs px-2 py-1" style={{ color: 'var(--coral)' }} onClick={() => deleteUnit(u.id)}>Excluir</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== IMAGES TAB ===== */}
          {tab === 'images' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold" style={{ color: 'var(--text)' }}>Imagens ({filteredImages.length})</h3>
                <label className="btn-primary text-xs cursor-pointer">
                  + Upload
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
                </label>
              </div>
              {!filterPid && <p className="text-xs mb-4" style={{ color: 'var(--text3)' }}>Selecione um projeto acima para fazer upload.</p>}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {filteredImages.map((img) => (
                  <div key={img.id} className="card overflow-hidden">
                    {img.url && <img src={img.url} alt={img.name} className="w-full aspect-video object-cover" />}
                    <div className="p-2">
                      <div className="text-xs font-medium truncate" style={{ color: 'var(--text)' }}>{img.name}</div>
                      <div className="text-[10px]" style={{ color: 'var(--text3)' }}>{img.image_type} | {img.type}</div>
                      <button className="text-[10px] mt-1" style={{ color: 'var(--coral)' }} onClick={() => deleteImage(img.id, img.storage_key)}>Excluir</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== HOTSPOTS TAB ===== */}
          {tab === 'hotspots' && (
            <div>
              <h3 className="font-semibold mb-4" style={{ color: 'var(--text)' }}>Hotspots ({filteredHotspots.length})</h3>
              <div className="space-y-2">
                {filteredHotspots.map((h) => (
                  <div key={h.id} className="card p-3 flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ background: STATUS_COLORS[h.status] }} />
                    <div className="flex-1">
                      <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>{h.title}</div>
                      <div className="text-[10px]" style={{ color: 'var(--text3)' }}>pitch: {h.pitch?.toFixed(1)} | yaw: {h.yaw?.toFixed(1)}</div>
                    </div>
                    <StatusBadge status={h.status} />
                    <button className="text-[10px]" style={{ color: 'var(--coral)' }} onClick={async () => {
                      if (!confirm('Excluir hotspot?')) return
                      await supabase.from('hotspots').delete().eq('id', h.id)
                      fetchAll()
                    }}>Excluir</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== USERS TAB ===== */}
          {tab === 'users' && (
            <div>
              <h3 className="font-semibold mb-4" style={{ color: 'var(--text)' }}>Usuários ({users.length})</h3>
              <div className="space-y-2">
                {users.map((u) => (
                  <div key={u.id} className="card p-3 flex items-center gap-3">
                    <div className="flex-1">
                      <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>{u.name || u.email}</div>
                      <div className="text-xs" style={{ color: 'var(--text3)' }}>{u.email}</div>
                    </div>
                    <select className="input max-w-[120px] text-xs" value={u.role} onChange={(e) => updateUserRole(u.id, e.target.value)}>
                      <option value="admin">Admin</option>
                      <option value="editor">Editor</option>
                      <option value="user">Viewer</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== PENDING TAB ===== */}
          {tab === 'pending' && (
            <div>
              <h3 className="font-semibold mb-4" style={{ color: 'var(--text)' }}>Solicitações de Acesso ({pendingCount} pendentes)</h3>
              <div className="space-y-2">
                {pendingReqs.map((r) => (
                  <div key={r.id} className="card p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>{r.name}</div>
                        <div className="text-xs" style={{ color: 'var(--text3)' }}>{r.email} | {r.company || 'N/A'} | {r.role}</div>
                      </div>
                      {r.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button className="btn-primary text-xs py-1" onClick={() => approvePending(r)}>Aprovar</button>
                          <button className="text-xs px-2 py-1" style={{ color: 'var(--coral)' }} onClick={() => rejectPending(r.id)}>Rejeitar</button>
                        </div>
                      ) : (
                        <span className="badge text-[10px]" style={{
                          background: r.status === 'approved' ? 'rgba(40,179,112,.15)' : 'rgba(217,87,58,.15)',
                          color: r.status === 'approved' ? '#28B370' : '#D9573A',
                        }}>
                          {r.status === 'approved' ? 'Aprovado' : 'Rejeitado'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
                {pendingReqs.length === 0 && (
                  <p className="text-sm" style={{ color: 'var(--text3)' }}>Nenhuma solicitação.</p>
                )}
              </div>
            </div>
          )}

          {/* ===== CONFIG TAB ===== */}
          {tab === 'config' && config && (
            <div className="space-y-4">
              <h3 className="font-semibold" style={{ color: 'var(--text)' }}>Configurações</h3>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text2)' }}>Título do Catálogo</label>
                <input className="input" value={config.cat_title} onChange={(e) => setConfig({ ...config, cat_title: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text2)' }}>Subtítulo</label>
                <input className="input" value={config.cat_sub} onChange={(e) => setConfig({ ...config, cat_sub: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text2)' }}>Tema Padrão</label>
                <select className="input" value={config.theme} onChange={(e) => setConfig({ ...config, theme: e.target.value as ThemeId })}>
                  {Object.entries(THEME_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text2)' }}>Domínio Permitido</label>
                <input className="input" value={config.allowed_domain} onChange={(e) => setConfig({ ...config, allowed_domain: e.target.value })} />
              </div>
              <button className="btn-primary text-xs" onClick={saveConfig}>Salvar Configurações</button>

              <hr style={{ borderColor: 'var(--border)' }} />

              <h4 className="font-semibold text-sm" style={{ color: 'var(--text)' }}>Backup / Export</h4>
              <button className="btn-secondary text-xs" onClick={exportJSON}>Exportar JSON</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
