'use client'

import type { Hotspot } from '@/lib/types'
import { STATUS_COLORS, STATUS_LABELS } from '@/lib/types'

interface ViewModalProps {
  open: boolean
  hotspot: Hotspot | null
  onClose: () => void
  onNavigate?: (targetImageId: string) => void
}

export default function ViewModal({ open, hotspot, onClose, onNavigate }: ViewModalProps) {
  if (!open || !hotspot) return null

  const color = STATUS_COLORS[hotspot.status]
  const label = STATUS_LABELS[hotspot.status]

  const infoRow = (labelText: string, value: string | null) => {
    if (!value) return null
    return (
      <div className="flex justify-between items-center py-2.5 border-b border-ink3/50">
        <span className="text-sand/50 text-sm font-body">{labelText}</span>
        <span className="text-sand font-body font-medium">{value}</span>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-ink2 rounded-2xl border border-ink3 w-full max-w-md overflow-hidden shadow-2xl">
        {/* Header with status color */}
        <div
          className="px-6 py-5"
          style={{ background: `linear-gradient(135deg, ${color}20, transparent)` }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-sand">{hotspot.title}</h2>
            <button
              onClick={onClose}
              className="text-sand/40 hover:text-sand transition-colors"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <span
            className="inline-flex items-center gap-1.5 mt-2 text-sm font-body font-medium px-3 py-1 rounded-full"
            style={{ backgroundColor: `${color}20`, color }}
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
            {label}
          </span>
        </div>

        {/* Info */}
        <div className="px-6 py-4 space-y-0">
          {infoRow('Andar', hotspot.floor)}
          {infoRow('Área', hotspot.area)}
          {infoRow('Capacidade', hotspot.capacity)}
          {infoRow('Valor', hotspot.price)}
          {infoRow('Vista', hotspot.view)}
        </div>

        {/* Description */}
        {hotspot.description && (
          <div className="px-6 pb-4">
            <p className="text-sand/60 text-sm font-body leading-relaxed">
              {hotspot.description}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="px-6 pb-6 flex gap-3">
          {hotspot.target_image_id && onNavigate && (
            <button
              onClick={() => onNavigate(hotspot.target_image_id!)}
              className="flex-1 bg-ocean hover:bg-wave text-white py-2.5 rounded-lg transition-colors font-body font-semibold text-sm"
            >
              Ver 360° da Unidade
            </button>
          )}
          {hotspot.link && (
            <a
              href={hotspot.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 border border-ocean text-wave hover:bg-ocean/20 py-2.5 rounded-lg transition-colors font-body font-semibold text-sm text-center"
            >
              Mais Detalhes
            </a>
          )}
          <button
            onClick={onClose}
            className="flex-1 border border-ink3 text-sand/60 py-2.5 rounded-lg hover:bg-ink3 transition-colors font-body text-sm"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  )
}
