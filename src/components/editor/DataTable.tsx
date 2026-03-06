'use client'

import type { Hotspot } from '@/lib/types'
import StatusBadge from '@/components/ui/StatusBadge'

interface DataTableProps {
  hotspots: Hotspot[]
  selectedId: string | null
  onSelect: (hotspot: Hotspot) => void
  onDelete?: (id: string) => void
  isAdmin: boolean
}

export default function DataTable({ hotspots, selectedId, onSelect, onDelete, isAdmin }: DataTableProps) {
  if (hotspots.length === 0) {
    return (
      <div className="p-6 text-center text-sand/30 text-sm font-body">
        Nenhum hotspot nesta imagem.
        {isAdmin && <p className="mt-1 text-xs">Use o modo &ldquo;Adicionar&rdquo; para criar pins.</p>}
      </div>
    )
  }

  return (
    <div className="overflow-auto flex-1">
      <table className="w-full text-sm font-body">
        <thead className="sticky top-0 bg-ink2 z-10">
          <tr className="text-sand/50 text-xs uppercase tracking-wider border-b border-ink3">
            <th className="text-left px-3 py-2">#</th>
            <th className="text-left px-3 py-2">Título</th>
            <th className="text-left px-3 py-2">Status</th>
            <th className="text-left px-3 py-2">Andar</th>
            <th className="text-left px-3 py-2">Área</th>
            <th className="text-left px-3 py-2">Capac.</th>
            <th className="text-left px-3 py-2">Valor</th>
            {isAdmin && <th className="px-3 py-2" />}
          </tr>
        </thead>
        <tbody>
          {hotspots.map((h, i) => (
            <tr
              key={h.id}
              onClick={() => onSelect(h)}
              className={`cursor-pointer border-b border-ink3/50 transition-colors ${
                selectedId === h.id
                  ? 'bg-wave/10 text-wave'
                  : 'text-sand/80 hover:bg-ink3/30'
              }`}
            >
              <td className="px-3 py-2 text-sand/40">{i + 1}</td>
              <td className="px-3 py-2 font-medium">{h.title}</td>
              <td className="px-3 py-2">
                <StatusBadge status={h.status} />
              </td>
              <td className="px-3 py-2 text-sand/60">{h.floor || '—'}</td>
              <td className="px-3 py-2 text-sand/60">{h.area || '—'}</td>
              <td className="px-3 py-2 text-sand/60">{h.capacity || '—'}</td>
              <td className="px-3 py-2 text-sand/60">{h.price || '—'}</td>
              {isAdmin && (
                <td className="px-3 py-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (confirm('Remover hotspot?')) onDelete?.(h.id)
                    }}
                    className="text-sand/30 hover:text-coral transition-colors"
                    title="Remover"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
