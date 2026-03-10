'use client'

import { useState, useEffect, useMemo } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useProjects } from '@/hooks/useProject'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Unit, AppConfig } from '@/lib/types'
import Header from '@/components/ui/Header'
import ProjectCard from '@/components/dashboard/ProjectCard'
import AdminPanel from '@/components/admin/AdminPanel'

type Filter = 'all' | 'avail' | 'reserv' | 'sold'

export default function CatalogPage() {
  const { user, profile, loading: authLoading, canEdit } = useAuth()
  const { projects, loading: projLoading } = useProjects()
  const [units, setUnits] = useState<Unit[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [showAdmin, setShowAdmin] = useState(false)
  const [config, setConfig] = useState<AppConfig | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    if (!authLoading && !user) router.push('/login')
  }, [authLoading, user, router])

  // Fetch all units for counts
  useEffect(() => {
    const fetchUnits = async () => {
      const { data } = await supabase.from('units').select('*')
      setUnits(data ?? [])
    }
    fetchUnits()
  }, [supabase])

  // Fetch config
  useEffect(() => {
    const fetchConfig = async () => {
      const { data } = await supabase.from('config').select('*').eq('id', 1).single()
      setConfig(data)
    }
    fetchConfig()
  }, [supabase])

  const filteredProjects = useMemo(() => {
    if (filter === 'all') return projects
    return projects.filter((p) => {
      const pUnits = units.filter((u) => u.project_id === p.id)
      return pUnits.some((u) => u.status === filter)
    })
  }, [projects, units, filter])

  const unitsFor = (pid: string) => units.filter((u) => u.project_id === pid)

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div style={{ color: 'var(--wave)' }} className="animate-pulse">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <Header
        breadcrumb={[{ label: 'Projetos' }]}
        onAdminClick={() => setShowAdmin(true)}
      />

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text)' }}>
            {config?.cat_title || 'Portfólio de Projetos'}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text2)' }}>
            {config?.cat_sub || 'Selecione um empreendimento para explorar'}
          </p>
        </div>

        {/* Filters */}
        <div className="flex justify-center gap-2 mb-8">
          {[
            { id: 'all' as Filter, label: 'Todos', color: 'var(--text2)' },
            { id: 'avail' as Filter, label: 'Disponíveis', color: '#28B370' },
            { id: 'reserv' as Filter, label: 'Reservados', color: '#C49535' },
            { id: 'sold' as Filter, label: 'Vendidos', color: '#D9573A' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all"
              style={{
                background: filter === f.id ? `${f.color}20` : 'var(--bg2)',
                color: filter === f.id ? f.color : 'var(--text3)',
                border: `1px solid ${filter === f.id ? f.color : 'var(--border)'}`,
              }}
            >
              {f.id !== 'all' && <span className="w-2 h-2 rounded-full" style={{ background: f.color }} />}
              {f.label}
            </button>
          ))}
        </div>

        {/* Project grid */}
        {projLoading ? (
          <div className="text-center py-20" style={{ color: 'var(--text3)' }}>Carregando projetos...</div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-20" style={{ color: 'var(--text3)' }}>
            <p className="text-lg mb-2">Nenhum projeto encontrado</p>
            {canEdit && <p className="text-sm">Use o painel Admin para criar um novo projeto.</p>}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredProjects.map((p) => (
              <ProjectCard key={p.id} project={p} units={unitsFor(p.id)} />
            ))}
          </div>
        )}
      </main>

      {/* Admin Panel */}
      {showAdmin && canEdit && (
        <AdminPanel onClose={() => setShowAdmin(false)} />
      )}
    </div>
  )
}
