'use client'

import { useRef, useState } from 'react'
import type { ProjectImage } from '@/lib/types'

interface ImageSidebarProps {
  images: ProjectImage[]
  selectedImageId: string | null
  onSelect: (image: ProjectImage) => void
  onUpload: (files: FileList, type: 'panorama' | 'floorplan') => void
  onDelete: (id: string, storageKey: string) => void
  isAdmin: boolean
}

export default function ImageSidebar({
  images,
  selectedImageId,
  onSelect,
  onUpload,
  onDelete,
  isAdmin,
}: ImageSidebarProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploadType, setUploadType] = useState<'panorama' | 'floorplan'>('panorama')
  const [dragOver, setDragOver] = useState(false)

  const panoramas = images.filter((i) => i.image_type === 'panorama')
  const floorplans = images.filter((i) => i.image_type === 'floorplan')

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length && isAdmin) {
      onUpload(e.dataTransfer.files, uploadType)
    }
  }

  return (
    <div className="w-64 bg-ink2 border-r border-ink3 flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-ink3">
        <h3 className="font-display text-lg text-sand">Imagens</h3>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Panoramas 360 */}
        <div>
          <h4 className="text-xs text-sand/50 uppercase tracking-wider mb-2 font-body">
            Panoramas 360°
          </h4>
          {panoramas.length === 0 && (
            <p className="text-sand/30 text-xs font-body">Nenhum panorama.</p>
          )}
          {panoramas.map((img) => (
            <button
              key={img.id}
              onClick={() => onSelect(img)}
              className={`w-full text-left rounded-lg overflow-hidden mb-2 border-2 transition-all ${
                selectedImageId === img.id
                  ? 'border-wave shadow-lg shadow-wave/10'
                  : 'border-transparent hover:border-ink3'
              }`}
            >
              <div className="aspect-video bg-ink3 relative">
                {img.url && (
                  <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                )}
                {isAdmin && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (confirm('Remover imagem?')) onDelete(img.id, img.storage_key)
                    }}
                    className="absolute top-1 right-1 bg-ink/70 text-coral w-5 h-5 rounded-full text-xs flex items-center justify-center hover:bg-coral hover:text-white transition-colors"
                  >
                    &times;
                  </button>
                )}
              </div>
              <div className="px-2 py-1.5 bg-ink3/50">
                <p className="text-sand text-xs truncate font-body">{img.name}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Floor Plans */}
        <div>
          <h4 className="text-xs text-sand/50 uppercase tracking-wider mb-2 font-body">
            Planta Baixa
          </h4>
          {floorplans.length === 0 && (
            <p className="text-sand/30 text-xs font-body">Nenhuma planta.</p>
          )}
          {floorplans.map((img) => (
            <button
              key={img.id}
              onClick={() => onSelect(img)}
              className={`w-full text-left rounded-lg overflow-hidden mb-2 border-2 transition-all ${
                selectedImageId === img.id
                  ? 'border-wave shadow-lg shadow-wave/10'
                  : 'border-transparent hover:border-ink3'
              }`}
            >
              <div className="aspect-video bg-ink3 relative">
                {img.url && (
                  <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                )}
                {isAdmin && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (confirm('Remover planta?')) onDelete(img.id, img.storage_key)
                    }}
                    className="absolute top-1 right-1 bg-ink/70 text-coral w-5 h-5 rounded-full text-xs flex items-center justify-center hover:bg-coral hover:text-white transition-colors"
                  >
                    &times;
                  </button>
                )}
              </div>
              <div className="px-2 py-1.5 bg-ink3/50">
                <p className="text-sand text-xs truncate font-body">{img.name}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Upload area */}
      {isAdmin && (
        <div
          className={`p-3 border-t border-ink3 ${dragOver ? 'bg-wave/10' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <div className="flex gap-2 mb-2">
            <button
              onClick={() => setUploadType('panorama')}
              className={`flex-1 text-xs py-1 rounded font-body transition-colors ${
                uploadType === 'panorama' ? 'bg-ocean text-white' : 'bg-ink3 text-sand/50'
              }`}
            >
              360°
            </button>
            <button
              onClick={() => setUploadType('floorplan')}
              className={`flex-1 text-xs py-1 rounded font-body transition-colors ${
                uploadType === 'floorplan' ? 'bg-ocean text-white' : 'bg-ink3 text-sand/50'
              }`}
            >
              Planta
            </button>
          </div>
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full border border-dashed border-ink3 rounded-lg py-3 text-sand/40 text-xs hover:border-wave hover:text-wave transition-colors font-body"
          >
            + Upload {uploadType === 'panorama' ? 'Panorama' : 'Planta'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                onUpload(e.target.files, uploadType)
                e.target.value = ''
              }
            }}
          />
        </div>
      )}
    </div>
  )
}
