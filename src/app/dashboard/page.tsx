'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { useProjects } from '@/hooks/useProject'
import ProjectCard from '@/components/dashboard/ProjectCard'
import NewProjectModal from '@/components/dashboard/NewProjectModal'
import type { Project } from '@/lib/types'

export default function DashboardPage() {
  const { user, profile, isAdmin, signOut, loading: authLoading } = useAuth()
  const { projects, loading, createProject, updateProject, deleteProject } = useProjects()
  const [showNewModal, setShowNewModal] = useState(false)
  const [editProject, setEditProject] = useState<Project | null>(null)
  const router = useRouter()

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink">
        <div className="text-wave animate-pulse font-display text-2xl">Carregando...</div>
      </div>
    )
  }

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este projeto? Todos os dados serão perdidos.')) {
      await deleteProject(id)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-ink">
      {/* Header */}
      <header className="border-b border-ink3 bg-ink2/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-sand">Seazone 360°</h1>
            <p className="text-sand/40 text-xs font-body">Hotspot Manager</p>
          </div>
          <div className="flex items-center gap-4">
            {isAdmin && (
              <button
                onClick={() => router.push('/admin')}
                className="text-sm text-sand/60 hover:text-wave transition-colors font-body"
              >
                Painel Admin
              </button>
            )}
            <span className="text-sand/40 text-xs font-body">
              {user?.email}
              {profile && (
                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-ink3 text-wave">
                  {profile.role}
                </span>
              )}
            </span>
            <button
              onClick={handleSignOut}
              className="text-sm text-sand/50 hover:text-coral transition-colors font-body"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Title + Add */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-display text-3xl text-sand">Projetos</h2>
            <p className="text-sand/40 font-body text-sm mt-1">
              {projects.length} {projects.length === 1 ? 'empreendimento' : 'empreendimentos'}
            </p>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowNewModal(true)}
              className="bg-ocean hover:bg-wave text-white px-5 py-2.5 rounded-lg font-body font-semibold transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Novo Projeto
            </button>
          )}
        </div>

        {/* Grid */}
        {projects.length === 0 ? (
          <div className="text-center py-20">
            <svg className="w-20 h-20 text-ink3 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <p className="text-sand/40 font-body">Nenhum projeto ainda.</p>
            {isAdmin && (
              <button
                onClick={() => setShowNewModal(true)}
                className="mt-4 text-wave hover:text-wave2 font-body transition-colors"
              >
                Criar primeiro projeto
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                isAdmin={isAdmin}
                onDelete={handleDelete}
                onEdit={setEditProject}
              />
            ))}
          </div>
        )}
      </main>

      {/* New Project Modal */}
      <NewProjectModal
        open={showNewModal}
        onClose={() => setShowNewModal(false)}
        onSubmit={async (name, desc) => {
          await createProject(name, desc)
        }}
      />

      {/* Edit Project Modal */}
      {editProject && (
        <NewProjectModal
          open={true}
          onClose={() => setEditProject(null)}
          onSubmit={async (name, desc) => {
            await updateProject(editProject.id, { name, description: desc })
            setEditProject(null)
          }}
          initialName={editProject.name}
          initialDescription={editProject.description || ''}
          title="Editar Projeto"
        />
      )}
    </div>
  )
}
