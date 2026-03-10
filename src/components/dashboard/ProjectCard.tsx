'use client'

import type { Project, Unit, UnitStatus } from '@/lib/types'
import { STATUS_COLORS } from '@/lib/types'
import Link from 'next/link'

interface Props {
  project: Project
  units: Unit[]
}

export default function ProjectCard({ project, units }: Props) {
  const countByStatus = (s: UnitStatus) => units.filter((u) => u.status === s).length
  const availCount = countByStatus('avail')
  const reservCount = countByStatus('reserv')
  const soldCount = countByStatus('sold')

  const coverUrl = project.img || project.cover_url

  return (
    <Link href={`/project/${project.id}`} className="card group transition-all hover:shadow-lg">
      {/* Image */}
      <div className="relative aspect-video overflow-hidden" style={{ background: 'var(--bg3)' }}>
        {coverUrl ? (
          <img src={coverUrl} alt={project.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center" style={{ color: 'var(--text3)' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="m21 15-5-5L5 21" />
            </svg>
          </div>
        )}
        {project.status && (
          <span className="absolute top-3 right-3 badge text-[10px] font-bold" style={{ background: 'var(--ocean)', color: 'white' }}>
            {project.status.toUpperCase()}
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-bold text-lg mb-1" style={{ color: 'var(--text)' }}>{project.name}</h3>
        {project.loc && (
          <p className="text-sm mb-3 flex items-center gap-1" style={{ color: 'var(--text2)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {project.loc}
          </p>
        )}

        {/* Status tags */}
        {units.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {availCount > 0 && (
              <span className="badge text-[10px]" style={{ background: `${STATUS_COLORS.avail}20`, color: STATUS_COLORS.avail }}>
                {availCount} DISPONÍVEIS
              </span>
            )}
            {reservCount > 0 && (
              <span className="badge text-[10px]" style={{ background: `${STATUS_COLORS.reserv}20`, color: STATUS_COLORS.reserv }}>
                {reservCount} RESERVADOS
              </span>
            )}
            {soldCount > 0 && (
              <span className="badge text-[10px]" style={{ background: `${STATUS_COLORS.sold}20`, color: STATUS_COLORS.sold }}>
                {soldCount} VENDIDOS
              </span>
            )}
          </div>
        )}
      </div>
    </Link>
  )
}
