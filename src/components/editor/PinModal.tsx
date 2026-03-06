'use client'

import { useState, useEffect } from 'react'
import type { Hotspot, HotspotStatus, ProjectImage } from '@/lib/types'
import { STATUS_COLORS, STATUS_LABELS } from '@/lib/types'

interface PinModalProps {
  open: boolean
  hotspot: Partial<Hotspot> | null
  onClose: () => void
  onSave: (data: Partial<Hotspot>) => void
  images?: ProjectImage[]
}

const STATUSES: HotspotStatus[] = ['avail', 'reserv', 'sold', 'custom']

export default function PinModal({ open, hotspot, onClose, onSave, images = [] }: PinModalProps) {
  const [form, setForm] = useState({
    title: '',
    status: 'avail' as HotspotStatus,
    floor: '',
    area: '',
    capacity: '',
    price: '',
    view: '',
    description: '',
    link: '',
    target_image_id: '' as string | null,
    size: 12,
  })

  useEffect(() => {
    if (hotspot) {
      setForm({
        title: hotspot.title || '',
        status: hotspot.status || 'avail',
        floor: hotspot.floor || '',
        area: hotspot.area || '',
        capacity: hotspot.capacity || '',
        price: hotspot.price || '',
        view: hotspot.view || '',
        description: hotspot.description || '',
        link: hotspot.link || '',
        target_image_id: hotspot.target_image_id || null,
        size: hotspot.size || 12,
      })
    }
  }, [hotspot])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      ...form,
      target_image_id: form.target_image_id || null,
    })
    onClose()
  }

  const field = (label: string, key: keyof typeof form, type = 'text') => (
    <div>
      <label className="block text-xs text-sand/60 mb-1 font-body">{label}</label>
      <input
        type={type}
        value={form[key] as string}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        className="w-full bg-ink3 border border-ink3 rounded-lg px-3 py-2 text-sand text-sm placeholder-sand/20 focus:outline-none focus:border-wave transition-colors font-body"
      />
    </div>
  )

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-ink2 rounded-2xl border border-ink3 w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
        <h2 className="font-display text-xl text-sand mb-5">
          {hotspot?.id ? 'Editar Hotspot' : 'Novo Hotspot'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {field('Título', 'title')}

          {/* Status */}
          <div>
            <label className="block text-xs text-sand/60 mb-1.5 font-body">Status</label>
            <div className="flex gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, status: s }))}
                  className={`flex-1 text-xs py-2 rounded-lg font-body font-medium transition-all border ${
                    form.status === s
                      ? 'border-current'
                      : 'border-transparent opacity-50 hover:opacity-80'
                  }`}
                  style={{ color: STATUS_COLORS[s], backgroundColor: `${STATUS_COLORS[s]}15` }}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          {/* Size control */}
          <div>
            <label className="block text-xs text-sand/60 mb-1 font-body">
              Tamanho do Pin: {form.size}px
            </label>
            <input
              type="range"
              min={6}
              max={30}
              value={form.size}
              onChange={(e) => setForm((f) => ({ ...f, size: Number(e.target.value) }))}
              className="w-full accent-wave"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {field('Andar', 'floor')}
            {field('Área', 'area')}
            {field('Capacidade', 'capacity')}
            {field('Valor', 'price')}
            {field('Vista', 'view')}
            {field('Link', 'link')}
          </div>

          {/* Target image (for floorplan hotspots that navigate to 360) */}
          {images.length > 0 && (
            <div>
              <label className="block text-xs text-sand/60 mb-1 font-body">
                Navegar para (360° da unidade)
              </label>
              <select
                value={form.target_image_id || ''}
                onChange={(e) => setForm((f) => ({ ...f, target_image_id: e.target.value || null }))}
                className="w-full bg-ink3 border border-ink3 rounded-lg px-3 py-2 text-sand text-sm focus:outline-none focus:border-wave transition-colors font-body"
              >
                <option value="">Nenhum</option>
                {images
                  .filter((i) => i.image_type === 'panorama')
                  .map((img) => (
                    <option key={img.id} value={img.id}>
                      {img.name}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs text-sand/60 mb-1 font-body">Descrição</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={3}
              className="w-full bg-ink3 border border-ink3 rounded-lg px-3 py-2 text-sand text-sm placeholder-sand/20 focus:outline-none focus:border-wave transition-colors font-body resize-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-ink3 text-sand/70 py-2.5 rounded-lg hover:bg-ink3 transition-colors font-body"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 bg-ocean hover:bg-wave text-white py-2.5 rounded-lg transition-colors font-body font-semibold"
            >
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
