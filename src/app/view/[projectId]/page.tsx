'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import PanoramaViewer from '@/components/viewer/PanoramaViewer'
import FloorPlanViewer from '@/components/viewer/FloorPlanViewer'
import ViewModal from '@/components/editor/ViewModal'
import type { Project, ProjectImage, Hotspot } from '@/lib/types'

export default function PublicViewPage() {
  const params = useParams()
  const projectId = params.projectId as string
  const supabase = createClient()

  const [project, setProject] = useState<Project | null>(null)
  const [images, setImages] = useState<ProjectImage[]>([])
  const [selectedImage, setSelectedImage] = useState<ProjectImage | null>(null)
  const [hotspots, setHotspots] = useState<Hotspot[]>([])
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(true)

  // Fetch project data
  useEffect(() => {
    const load = async () => {
      const { data: proj } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single()
      setProject(proj)

      const { data: imgs } = await supabase
        .from('images')
        .select('*')
        .eq('project_id', projectId)
        .order('order_index', { ascending: true })
      setImages(imgs ?? [])

      if (imgs && imgs.length > 0) {
        setSelectedImage(imgs[0])
      }

      setLoading(false)
    }
    load()
  }, [projectId, supabase])

  // Fetch hotspots when image changes
  useEffect(() => {
    if (!selectedImage) return

    const load = async () => {
      const { data } = await supabase
        .from('hotspots')
        .select('*')
        .eq('image_id', selectedImage.id)
        .order('order_index', { ascending: true })
      setHotspots(data ?? [])
    }
    load()
  }, [selectedImage, supabase])

  const handleNavigateToImage = (targetImageId: string) => {
    const target = images.find((i) => i.id === targetImageId)
    if (target) {
      setSelectedImage(target)
      setShowModal(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink">
        <div className="text-wave animate-pulse font-display text-2xl">Carregando...</div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink">
        <div className="text-coral font-body text-lg">Projeto não encontrado.</div>
      </div>
    )
  }

  const isPanorama = selectedImage?.image_type === 'panorama'
  const isFloorplan = selectedImage?.image_type === 'floorplan'
  const panoramas = images.filter((i) => i.image_type === 'panorama')
  const floorplans = images.filter((i) => i.image_type === 'floorplan')

  return (
    <div className="h-screen flex flex-col bg-ink overflow-hidden">
      {/* Header */}
      <header className="h-14 border-b border-ink3 bg-ink2/50 backdrop-blur-sm flex items-center justify-between px-6 shrink-0 z-40">
        <div>
          <h1 className="font-display text-xl text-sand">{project.name}</h1>
          {project.description && (
            <p className="text-sand/40 text-xs font-body">{project.description}</p>
          )}
        </div>
        <div className="font-display text-sm text-wave tracking-widest">
          SEAZONE 360°
        </div>
      </header>

      {/* Viewer */}
      <div className="flex-1 relative">
        {selectedImage?.url ? (
          isPanorama ? (
            <PanoramaViewer
              imageUrl={selectedImage.url}
              hotspots={hotspots}
              isAdmin={false}
              onHotspotClick={(h) => {
                setSelectedHotspot(h)
                setShowModal(true)
              }}
            />
          ) : isFloorplan ? (
            <FloorPlanViewer
              imageUrl={selectedImage.url}
              hotspots={hotspots}
              isAdmin={false}
              onHotspotClick={(h) => {
                setSelectedHotspot(h)
                setShowModal(true)
              }}
            />
          ) : null
        ) : (
          <div className="flex items-center justify-center h-full text-sand/30 font-body">
            Nenhuma imagem disponível
          </div>
        )}
      </div>

      {/* Bottom image thumbnails */}
      {images.length > 1 && (
        <div className="h-24 border-t border-ink3 bg-ink2/80 backdrop-blur-sm px-4 flex items-center gap-3 overflow-x-auto shrink-0">
          {/* Panoramas */}
          {panoramas.length > 0 && (
            <>
              <span className="text-sand/30 text-[10px] uppercase tracking-wider font-body shrink-0">
                360°
              </span>
              {panoramas.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(img)}
                  className={`shrink-0 w-28 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                    selectedImage?.id === img.id
                      ? 'border-wave shadow-lg shadow-wave/20'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  {img.url && (
                    <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                  )}
                </button>
              ))}
            </>
          )}

          {/* Divider */}
          {panoramas.length > 0 && floorplans.length > 0 && (
            <div className="w-px h-10 bg-ink3 shrink-0 mx-2" />
          )}

          {/* Floorplans */}
          {floorplans.length > 0 && (
            <>
              <span className="text-sand/30 text-[10px] uppercase tracking-wider font-body shrink-0">
                Planta
              </span>
              {floorplans.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(img)}
                  className={`shrink-0 w-28 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                    selectedImage?.id === img.id
                      ? 'border-wave shadow-lg shadow-wave/20'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  {img.url && (
                    <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                  )}
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {/* View Modal */}
      <ViewModal
        open={showModal}
        hotspot={selectedHotspot}
        onClose={() => {
          setShowModal(false)
          setSelectedHotspot(null)
        }}
        onNavigate={handleNavigateToImage}
      />
    </div>
  )
}
