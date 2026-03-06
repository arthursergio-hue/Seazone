'use client'

import type { Project } from '@/lib/types'
import Link from 'next/link'

interface ProjectCardProps {
  project: Project
  isAdmin: boolean
  onDelete?: (id: string) => void
  onEdit?: (project: Project) => void
}

export default function ProjectCard({ project, isAdmin, onDelete, onEdit }: ProjectCardProps) {
  return (
    <div className="group relative bg-ink2 rounded-xl overflow-hidden border border-ink3 hover:border-ocean transition-all duration-300 hover:shadow-lg hover:shadow-ocean/10">
      <Link href={`/dashboard/${project.id}`} className="block">
        {/* Cover Image */}
        <div className="aspect-[16/10] bg-ink3 relative overflow-hidden">
          {project.cover_url ? (
            <img
              src={project.cover_url}
              alt={project.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg className="w-16 h-16 text-ink3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
        </div>

        {/* Info */}
        <div className="p-4">
          <h3 className="font-display text-xl font-semibold text-sand group-hover:text-wave transition-colors">
            {project.name}
          </h3>
          {project.description && (
            <p className="text-sand/50 text-sm mt-1 line-clamp-2 font-body">
              {project.description}
            </p>
          )}
          <p className="text-sand/30 text-xs mt-2 font-body">
            {new Date(project.created_at).toLocaleDateString('pt-BR')}
          </p>
        </div>
      </Link>

      {/* Admin actions */}
      {isAdmin && (
        <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.preventDefault(); onEdit?.(project) }}
            className="bg-ink/80 backdrop-blur-sm p-2 rounded-lg hover:bg-ocean transition-colors"
            title="Editar"
          >
            <svg className="w-4 h-4 text-sand" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            onClick={(e) => { e.preventDefault(); onDelete?.(project.id) }}
            className="bg-ink/80 backdrop-blur-sm p-2 rounded-lg hover:bg-coral transition-colors"
            title="Excluir"
          >
            <svg className="w-4 h-4 text-sand" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}
