'use client'

import { useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { useProject } from '@/hooks/useProject'
import { useImages } from '@/hooks/useImages'
import { useHotspots } from '@/hooks/useHotspots'
import ImageSidebar from '@/components/editor/ImageSidebar'
import PanoramaViewer from '@/components/viewer/PanoramaViewer'
import FloorPlanViewer from '@/components/viewer/FloorPlanViewer'
import DataTable from '@/components/editor/DataTable'
import PinModal from '@/components/editor/PinModal'
import ViewModal from '@/components/editor/ViewModal'
import type { Hotspot, ProjectImage } from '@/lib/types'

export default function ProjectEditorPage() {
  const params = useParams()
  const projectId = params.projectId as string
  const router = useRouter()
  const { isAdmin, loading: authLoading } = useAuth()
  const { project, loading: projLoading } = useProject(projectId)
  const { images, uploadImage, deleteImage } = useImages(projectId)
  const [selectedImage, setSelectedImage] = useState<ProjectImage | null>(null)
  const { hotspots, createHotspot, updateHotspot, deleteHotspot } = useHotspots(
    selectedImage?.id ?? null,
    projectId
  )

  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null)
  const [addMode, setAddMode] = useState(false)
  const [showPinModal, setShowPinModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [pendingPosition, setPendingPosition] = useState<{ x: number; y: number } | null>(null)

  // Auto-select first image
  if (!selectedImage && images.length > 0) {
    setSelectedImage(images[0])
  }

  const handleUpload = async (files: FileList, type: 'panorama' | 'floorplan') => {
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const name = file.name.replace(/\.[^.]+$/, '')
      await uploadImage(file, name, type)
    }
  }

  const handleAddHotspot = useCallback((x: number, y: number) => {
    setPendingPosition({ x, y })
    setShowPinModal(true)
  }, [])

  const handleSavePin = async (data: Partial<Hotspot>) => {
    if (selectedHotspot?.id) {
      // Edit existing
      await updateHotspot(selectedHotspot.id, data)
    } else if (pendingPosition && selectedImage) {
      // Create new
      const maxOrder = hotspots.length > 0 ? Math.max(...hotspots.map((h) => h.order_index)) : -1
      await createHotspot({
        image_id: selectedImage.id,
        project_id: projectId,
        x: pendingPosition.x,
        y: pendingPosition.y,
        title: data.title || 'Nova Unidade',
        status: data.status || 'avail',
        floor: data.floor || null,
        area: data.area || null,
        capacity: data.capacity || null,
        price: data.price || null,
        view: data.view || null,
        description: data.description || null,
        link: data.link || null,
        target_image_id: data.target_image_id || null,
        size: data.size || 12,
        order_index: maxOrder + 1,
      })
    }
    setSelectedHotspot(null)
    setPendingPosition(null)
    setShowPinModal(false)
  }

  const handleMoveHotspot = async (id: string, x: number, y: number) => {
    await updateHotspot(id, { x, y })
  }

  const handleHotspotClick = (h: Hotspot) => {
    setSelectedHotspot(h)
    if (isAdmin) {
      setShowPinModal(true)
    } else {
      setShowViewModal(true)
    }
  }

  const handleNavigateToImage = (targetImageId: string) => {
    const target = images.find((i) => i.id === targetImageId)
    if (target) {
      setSelectedImage(target)
      setShowViewModal(false)
    }
  }

  const handleDeleteHotspot = async (id: string) => {
    await deleteHotspot(id)
    if (selectedHotspot?.id === id) setSelectedHotspot(null)
  }

  // Keyboard shortcuts
  if (typeof window !== 'undefined') {
    // Handle Delete key
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' && selectedHotspot && isAdmin && !showPinModal) {
        if (confirm('Remover hotspot selecionado?')) {
          handleDeleteHotspot(selectedHotspot.id)
        }
      }
      if (e.key === 'Escape') {
        setAddMode(false)
        setShowPinModal(false)
        setShowViewModal(false)
      }
    }
    // Using effect-like pattern but inline
    if (typeof document !== 'undefined') {
      document.onkeydown = handleKeyDown
    }
  }

  if (authLoading || projLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink">
        <div className="text-wave animate-pulse font-display text-2xl">Carregando...</div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink">
        <div className="text-coral font-body">Projeto não encontrado.</div>
      </div>
    )
  }

  const isPanorama = selectedImage?.image_type === 'panorama'
  const isFloorplan = selectedImage?.image_type === 'floorplan'

  return (
    <div className="h-screen flex flex-col bg-ink overflow-hidden">
      {/* Header */}
      <header className="h-14 border-b border-ink3 bg-ink2/50 backdrop-blur-sm flex items-center justify-between px-4 shrink-0 z-40">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-sand/50 hover:text-wave transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="font-display text-lg text-sand">{project.name}</h1>
          {selectedImage && (
            <span className="text-sand/40 text-sm font-body">/ {selectedImage.name}</span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <>
              <button
                onClick={() => setAddMode(!addMode)}
                className={`px-4 py-1.5 rounded-lg text-sm font-body font-medium transition-all ${
                  addMode
                    ? 'bg-wave text-white'
                    : 'bg-ink3 text-sand/60 hover:text-wave hover:bg-ink3/80'
                }`}
              >
                {addMode ? 'Adicionando...' : '+ Adicionar Pin'}
              </button>
            </>
          )}
          <span className="text-sand/30 text-xs font-body">
            {hotspots.length} hotspot{hotspots.length !== 1 ? 's' : ''}
          </span>
        </div>
      </header>

      {/* Main layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar - images */}
        <ImageSidebar
          images={images}
          selectedImageId={selectedImage?.id ?? null}
          onSelect={setSelectedImage}
          onUpload={handleUpload}
          onDelete={deleteImage}
          isAdmin={isAdmin}
        />

        {/* Center - viewer */}
        <div className="flex-1 relative">
          {selectedImage?.url ? (
            isPanorama ? (
              <PanoramaViewer
                imageUrl={selectedImage.url}
                hotspots={hotspots}
                isAdmin={isAdmin}
                addMode={addMode}
                selectedHotspotId={selectedHotspot?.id ?? null}
                onHotspotClick={handleHotspotClick}
                onAddHotspot={handleAddHotspot}
                onMoveHotspot={handleMoveHotspot}
              />
            ) : isFloorplan ? (
              <FloorPlanViewer
                imageUrl={selectedImage.url}
                hotspots={hotspots}
                isAdmin={isAdmin}
                addMode={addMode}
                selectedHotspotId={selectedHotspot?.id ?? null}
                onHotspotClick={handleHotspotClick}
                onAddHotspot={handleAddHotspot}
                onMoveHotspot={handleMoveHotspot}
              />
            ) : null
          ) : (
            <div className="flex items-center justify-center h-full text-sand/30 font-body">
              {images.length === 0
                ? 'Faça upload de uma imagem para começar'
                : 'Selecione uma imagem'}
            </div>
          )}
        </div>

        {/* Right sidebar - data table */}
        <div className="w-80 bg-ink2 border-l border-ink3 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-ink3">
            <h3 className="font-display text-sm text-sand">Hotspots</h3>
          </div>
          <DataTable
            hotspots={hotspots}
            selectedId={selectedHotspot?.id ?? null}
            onSelect={(h) => {
              setSelectedHotspot(h)
              if (!isAdmin) setShowViewModal(true)
            }}
            onDelete={isAdmin ? handleDeleteHotspot : undefined}
            isAdmin={isAdmin}
          />
        </div>
      </div>

      {/* Modals */}
      <PinModal
        open={showPinModal}
        hotspot={selectedHotspot || (pendingPosition ? { x: pendingPosition.x, y: pendingPosition.y } : null)}
        onClose={() => {
          setShowPinModal(false)
          setSelectedHotspot(null)
          setPendingPosition(null)
        }}
        onSave={handleSavePin}
        images={images}
      />

      <ViewModal
        open={showViewModal}
        hotspot={selectedHotspot}
        onClose={() => {
          setShowViewModal(false)
          setSelectedHotspot(null)
        }}
        onNavigate={handleNavigateToImage}
      />
    </div>
  )
}
