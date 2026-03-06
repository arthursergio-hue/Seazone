'use client'

import { useState } from 'react'

interface NewProjectModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (name: string, description: string) => Promise<void>
  initialName?: string
  initialDescription?: string
  title?: string
}

export default function NewProjectModal({
  open,
  onClose,
  onSubmit,
  initialName = '',
  initialDescription = '',
  title = 'Novo Projeto',
}: NewProjectModalProps) {
  const [name, setName] = useState(initialName)
  const [description, setDescription] = useState(initialDescription)
  const [loading, setLoading] = useState(false)

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    await onSubmit(name.trim(), description.trim())
    setLoading(false)
    setName('')
    setDescription('')
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-ink2 rounded-2xl border border-ink3 w-full max-w-md p-6 shadow-2xl">
        <h2 className="font-display text-2xl text-sand mb-6">{title}</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-sand/70 mb-1.5 font-body">
              Nome do Projeto
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Reserva Atlântica"
              required
              className="w-full bg-ink3 border border-ink3 rounded-lg px-4 py-3 text-sand placeholder-sand/30 focus:outline-none focus:border-wave transition-colors font-body"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm text-sand/70 mb-1.5 font-body">
              Descrição (opcional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve descrição do empreendimento..."
              rows={3}
              className="w-full bg-ink3 border border-ink3 rounded-lg px-4 py-3 text-sand placeholder-sand/30 focus:outline-none focus:border-wave transition-colors font-body resize-none"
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
              disabled={loading || !name.trim()}
              className="flex-1 bg-ocean hover:bg-wave text-white py-2.5 rounded-lg transition-colors font-body font-semibold disabled:opacity-50"
            >
              {loading ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
