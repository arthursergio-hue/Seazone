'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import type { Project, ProjectImage, Hotspot, NavPin, Unit, Floorplan, FpHotspot, FpNavPin } from '@/lib/types'
import { STATUS_LABELS } from '@/lib/types'
import Header from '@/components/ui/Header'
import PanoramaViewer from '@/components/viewer/PanoramaViewer'
import FloorPlanViewer from '@/components/viewer/FloorPlanViewer'
import UnitModal from '@/components/viewer/UnitModal'

export default function ProjectViewerPage() {
  const { id } = useParams<{ id: string }>()
  const { user, profile, loading: authLoading, canEdit } = useAuth()
  const router = useRouter()
  const supabase = createClient()

  const [project, setProject] = useState<Project | null>(null)
  const [images, setImages] = useState<ProjectImage[]>([])
  const [hotspots, setHotspots] = useState<Hotspot[]>([])
  const [navpins, setNavpins] = useState<NavPin[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [floorplans, setFloorplans] = useState<Floorplan[]>([])
  const [fpHotspots, setFpHotspots] = useState<FpHotspot[]>([])
  const [fpNavpins, setFpNavpins] = useState<FpNavPin[]>([])

  const [currentImageId, setCurrentImageId] = useState<string | null>(null)
  const [showFloorPlan, setShowFloorPlan] = useState(false)
  const [currentFloorplanId, setCurrentFloorplanId] = useState<string | null>(null)
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null)
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null)
  const [addMode, setAddMode] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  // Fetch all data
  const fetchData = useCallback(async () => {
    if (!id) return
    const [pRes, iRes, uRes, fpRes] = await Promise.all([
      supabase.from('projects').select('*').eq('id', id).single(),
      supabase.from('images').select('*').eq('project_id', id).order('order_index'),
      supabase.from('units').select('*').eq('project_id', id).order('name'),
      supabase.from('floorplans').select('*').eq('project_id', id),
    ])
    setProject(pRes.data)
    setImages(iRes.data ?? [])
    setUnits(uRes.data ?? [])
    setFloorplans(fpRes.data ?? [])

    if (iRes.data?.length && !currentImageId) {
      setCurrentImageId(iRes.data[0].id)
    }
    if (fpRes.data?.length) {
      setCurrentFloorplanId(fpRes.data[0].id)
    }
  }, [id, supabase, currentImageId])

  useEffect(() => { fetchData() }, [fetchData])

  // Fetch hotspots/navpins for current image
  useEffect(() => {
    if (!currentImageId) return
    const fetchPins = async () => {
      const [hRes, nRes] = await Promise.all([
        supabase.from('hotspots').select('*').eq('image_id', currentImageId).order('order_index'),
        supabase.from('navpins').select('*').eq('image_id', currentImageId),
      ])
      setHotspots(hRes.data ?? [])
      setNavpins(nRes.data ?? [])
    }
    fetchPins()

    // Realtime
    const channel = supabase
      .channel(`viewer-${currentImageId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hotspots', filter: `image_id=eq.${currentImageId}` }, () => fetchPins())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'units' }, () => fetchData())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [currentImageId, supabase, fetchData])

  // Fetch floor plan pins
  useEffect(() => {
    if (!currentFloorplanId || !id) return
    const fetchFpPins = async () => {
      const [fphRes, fpnRes] = await Promise.all([
        supabase.from('fphotspots').select('*').eq('floorplan_id', currentFloorplanId),
        supabase.from('fpnavpins').select('*').eq('floorplan_id', currentFloorplanId),
      ])
      setFpHotspots(fphRes.data ?? [])
      setFpNavpins(fpnRes.data ?? [])
    }
    fetchFpPins()
  }, [currentFloorplanId, id, supabase])

  useEffect(() => {
    if (!authLoading && !user) router.push('/login')
  }, [authLoading, user, router])

  const currentImage = images.find((i) => i.id === currentImageId)
  const currentFloorplan = floorplans.find((f) => f.id === currentFloorplanId)
  const panoramas = images.filter((i) => i.image_type === 'panorama')

  // Handlers
  const handleHotspotClick = (h: Hotspot) => {
    if (h.unit_id) {
      const unit = units.find((u) => u.id === h.unit_id)
      if (unit) { setSelectedUnit(unit); return }
    }
    setSelectedHotspot(h)
  }

  const handleNavPinClick = (n: NavPin) => {
    if (n.target) setCurrentImageId(n.target)
  }

  const handleFpNavPinClick = (n: FpNavPin) => {
    if (n.target) {
      setCurrentImageId(n.target)
      setShowFloorPlan(false)
    }
  }

  const handleFpPinClick = (pin: FpHotspot) => {
    if (pin.unit_id) {
      const unit = units.find((u) => u.id === pin.unit_id)
      if (unit) setSelectedUnit(unit)
    }
  }

  const handleAddHotspot = async (pitch: number, yaw: number) => {
    if (!currentImageId || !id) return
    const title = prompt('Nome do hotspot:')
    if (!title) return
    await supabase.from('hotspots').insert({
      image_id: currentImageId, project_id: id,
      pitch, yaw, title, status: 'avail', size: 26,
    })
    // Refetch via realtime
  }

  const handleMoveHotspot = async (hid: string, pitch: number, yaw: number) => {
    await supabase.from('hotspots').update({ pitch, yaw, updated_at: new Date().toISOString() }).eq('id', hid)
  }

  if (authLoading || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div style={{ color: 'var(--wave)' }} className="animate-pulse">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col" style={{ background: 'var(--bg)' }}>
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 py-2 z-30" style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)' }}>
        <button onClick={() => router.push('/')} className="text-sm" style={{ color: 'var(--wave)' }}>← Projetos</button>
        <span style={{ color: 'var(--text3)' }}>›</span>
        <span className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{project.name}</span>
        <div className="flex-1" />

        {canEdit && (
          <>
            <button
              onClick={() => setAddMode(!addMode)}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium ${addMode ? 'text-white' : ''}`}
              style={{ background: addMode ? 'var(--wave)' : 'var(--bg3)', color: addMode ? 'white' : 'var(--text2)' }}
            >
              {addMode ? '✕ Cancelar' : '📍 Adicionar Pin'}
            </button>
          </>
        )}

        {floorplans.length > 0 && (
          <button
            onClick={() => setShowFloorPlan(!showFloorPlan)}
            className="text-xs px-3 py-1.5 rounded-lg font-medium"
            style={{ background: showFloorPlan ? 'var(--wave)' : 'var(--bg3)', color: showFloorPlan ? 'white' : 'var(--text2)' }}
          >
            🏗 Planta Baixa
          </button>
        )}

        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="text-xs px-2 py-1.5 rounded-lg"
          style={{ background: 'var(--bg3)', color: 'var(--text2)' }}
        >
          {sidebarOpen ? '→' : '←'}
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main viewer */}
        <div className="flex-1 relative">
          {showFloorPlan && currentFloorplan?.url ? (
            <FloorPlanViewer
              planUrl={currentFloorplan.url}
              pins={fpHotspots}
              navpins={fpNavpins}
              units={units}
              isAdmin={canEdit}
              addMode={addMode}
              onPinClick={handleFpPinClick}
              onNavPinClick={handleFpNavPinClick}
            />
          ) : currentImage?.url ? (
            <PanoramaViewer
              imageUrl={currentImage.url}
              hotspots={hotspots}
              navpins={navpins}
              units={units}
              isAdmin={canEdit}
              addMode={addMode}
              onHotspotClick={handleHotspotClick}
              onNavPinClick={handleNavPinClick}
              onAddHotspot={handleAddHotspot}
              onMoveHotspot={handleMoveHotspot}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center" style={{ color: 'var(--text3)' }}>
              <div className="text-center">
                <p className="text-lg mb-2">Nenhuma imagem</p>
                <p className="text-sm">Use o painel Admin para adicionar imagens 360°.</p>
              </div>
            </div>
          )}

          {/* Floor plan selector */}
          {showFloorPlan && floorplans.length > 1 && (
            <div className="absolute top-4 left-4 z-20 flex gap-1">
              {floorplans.map((fp) => (
                <button
                  key={fp.id}
                  onClick={() => setCurrentFloorplanId(fp.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium"
                  style={{
                    background: currentFloorplanId === fp.id ? 'var(--wave)' : 'var(--bg2)',
                    color: currentFloorplanId === fp.id ? 'white' : 'var(--text2)',
                  }}
                >
                  {fp.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar — image list */}
        {sidebarOpen && (
          <div className="w-[280px] flex-shrink-0 overflow-y-auto" style={{ background: 'var(--bg2)', borderLeft: '1px solid var(--border)' }}>
            <div className="p-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--text3)' }}>
                Imagens ({panoramas.length})
              </h3>
              <div className="space-y-2">
                {panoramas.map((img) => (
                  <button
                    key={img.id}
                    onClick={() => { setCurrentImageId(img.id); setShowFloorPlan(false) }}
                    className="w-full rounded-lg overflow-hidden text-left transition-all"
                    style={{
                      border: currentImageId === img.id ? '2px solid var(--wave)' : '1px solid var(--border)',
                      opacity: currentImageId === img.id ? 1 : 0.7,
                    }}
                  >
                    {img.url && (
                      <img src={img.url} alt={img.name} className="w-full aspect-video object-cover" />
                    )}
                    <div className="px-2 py-1.5">
                      <div className="text-xs font-medium truncate" style={{ color: 'var(--text)' }}>{img.name}</div>
                      <div className="text-[10px]" style={{ color: 'var(--text3)' }}>{img.type === '360int' ? 'Interior' : 'Exterior'}</div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Units list */}
              {units.length > 0 && (
                <>
                  <h3 className="text-xs font-semibold uppercase tracking-wide mt-6 mb-3" style={{ color: 'var(--text3)' }}>
                    Unidades ({units.length})
                  </h3>
                  <div className="space-y-1">
                    {units.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => setSelectedUnit(u)}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-all hover:opacity-80"
                        style={{ background: 'var(--bg3)' }}
                      >
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{
                          background: u.status === 'avail' ? '#28B370' : u.status === 'reserv' ? '#C49535' : '#D9573A',
                        }} />
                        <span className="flex-1 truncate" style={{ color: 'var(--text)' }}>{u.name}</span>
                        <span className="text-[10px]" style={{ color: 'var(--text3)' }}>{STATUS_LABELS[u.status]}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Unit Modal */}
      {(selectedUnit || selectedHotspot) && (
        <UnitModal
          unit={selectedUnit}
          hotspot={selectedHotspot}
          project={project}
          onClose={() => { setSelectedUnit(null); setSelectedHotspot(null) }}
        />
      )}
    </div>
  )
}
