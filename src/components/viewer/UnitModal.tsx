'use client'

import type { Unit, Project } from '@/lib/types'
import StatusBadge from '@/components/ui/StatusBadge'

interface Props {
  unit: Unit | null
  hotspot?: { title: string; description?: string | null; floor?: string | null; area?: string | null; capacity?: string | null; price?: string | null; status: string } | null
  project: Project | null
  onClose: () => void
}

export default function UnitModal({ unit, hotspot, project, onClose }: Props) {
  const data = unit || hotspot
  if (!data) return null

  const name = unit?.name || hotspot?.title || ''
  const status = (unit?.status || hotspot?.status || 'avail') as 'avail' | 'reserv' | 'sold' | 'custom'

  const waNumber = project?.wa
  const waUrl = waNumber
    ? `https://wa.me/55${waNumber}?text=${encodeURIComponent(`Tenho interesse na unidade ${name}`)}`
    : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60" />
      <div className="card relative max-w-md w-full p-6 animate-fadeIn" onClick={(e) => e.stopPropagation()}>
        {/* Close */}
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'var(--bg3)', color: 'var(--text3)' }}>
          ✕
        </button>

        {/* Name + Status */}
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text)' }}>{name}</h2>
        <StatusBadge status={status} size="md" />

        {/* Info */}
        <div className="mt-4 space-y-2">
          {(unit?.capacity || hotspot?.capacity) && (
            <div className="flex justify-between text-sm">
              <span style={{ color: 'var(--text3)' }}>Capacidade</span>
              <span style={{ color: 'var(--text)' }}>{unit?.capacity || hotspot?.capacity}</span>
            </div>
          )}
          {(unit?.price || hotspot?.price) && (
            <div className="flex justify-between text-sm">
              <span style={{ color: 'var(--text3)' }}>Valor</span>
              <span className="font-semibold" style={{ color: 'var(--text)' }}>{unit?.price || hotspot?.price}</span>
            </div>
          )}
          {(unit?.area || hotspot?.area) && (
            <div className="flex justify-between text-sm">
              <span style={{ color: 'var(--text3)' }}>Área</span>
              <span style={{ color: 'var(--text)' }}>{unit?.area || hotspot?.area}</span>
            </div>
          )}
          {(unit?.floor || hotspot?.floor) && (
            <div className="flex justify-between text-sm">
              <span style={{ color: 'var(--text3)' }}>Andar</span>
              <span style={{ color: 'var(--text)' }}>{unit?.floor || hotspot?.floor}</span>
            </div>
          )}
          {(unit?.description || hotspot?.description) && (
            <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
              <p className="text-sm" style={{ color: 'var(--text2)' }}>{unit?.description || hotspot?.description}</p>
            </div>
          )}
        </div>

        {/* Unit plan image */}
        {unit?.plan && (
          <div className="mt-4">
            <img src={unit.plan} alt="Planta" className="w-full rounded-lg" />
          </div>
        )}

        {/* WhatsApp button */}
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 btn-primary w-full flex items-center justify-center gap-2"
            style={{ background: '#25D366' }}
          >
            <span>💬</span> Falar no WhatsApp
          </a>
        )}
      </div>
    </div>
  )
}
