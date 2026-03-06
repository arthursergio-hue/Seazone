'use client'

import { useRef, useState } from 'react'
import type { Hotspot } from '@/lib/types'
import { STATUS_COLORS } from '@/lib/types'
import { clamp } from '@/lib/utils'

interface FloorPlanViewerProps {
  imageUrl: string
  hotspots: Hotspot[]
  isAdmin?: boolean
  onHotspotClick?: (hotspot: Hotspot) => void
  onAddHotspot?: (x: number, y: number) => void
  onMoveHotspot?: (id: string, x: number, y: number) => void
  selectedHotspotId?: string | null
  addMode?: boolean
}

export default function FloorPlanViewer({
  imageUrl,
  hotspots,
  isAdmin = false,
  onHotspotClick,
  onAddHotspot,
  onMoveHotspot,
  selectedHotspotId,
  addMode = false,
}: FloorPlanViewerProps) {
  const imgRef = useRef<HTMLImageElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null)

  // Drag state
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const dragStartRef = useRef({ x: 0, y: 0, hx: 0, hy: 0 })

  const handleImageClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!addMode || !isAdmin || draggingId) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    onAddHotspot?.(x, y)
  }

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    setZoom((prev) => clamp(prev + (e.deltaY < 0 ? 0.12 : -0.12), 0.25, 4))
  }

  const handleHotspotMouseDown = (e: React.MouseEvent, h: Hotspot) => {
    if (!isAdmin) return
    e.stopPropagation()
    e.preventDefault()
    setDraggingId(h.id)
    dragStartRef.current = { x: e.clientX, y: e.clientY, hx: h.x, hy: h.y }

    const handleMove = (me: MouseEvent) => {
      const img = imgRef.current
      if (!img) return
      const rect = img.getBoundingClientRect()
      const dx = ((me.clientX - dragStartRef.current.x) / rect.width) * 100
      const dy = ((me.clientY - dragStartRef.current.y) / rect.height) * 100
      onMoveHotspot?.(h.id, clamp(dragStartRef.current.hx + dx, 0, 100), clamp(dragStartRef.current.hy + dy, 0, 100))
    }

    const handleUp = () => {
      setDraggingId(null)
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleUp)
    }

    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleUp)
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-auto bg-ink flex items-center justify-center"
      onWheel={handleWheel}
    >
      <div
        className="relative inline-block"
        style={{ transform: `scale(${zoom})`, transformOrigin: 'center center', transition: 'transform 0.1s' }}
      >
        <img
          ref={imgRef}
          src={imageUrl}
          alt="Planta baixa"
          className="max-w-none"
          onClick={handleImageClick}
          style={{ cursor: addMode ? 'crosshair' : 'default' }}
          draggable={false}
        />

        {/* Hotspot pins */}
        {hotspots.map((h) => {
          const isSelected = selectedHotspotId === h.id
          const size = h.size || 12
          const color = STATUS_COLORS[h.status] || STATUS_COLORS.avail

          return (
            <div
              key={h.id}
              className="absolute z-10"
              style={{
                left: `${h.x}%`,
                top: `${h.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              onMouseDown={(e) => handleHotspotMouseDown(e, h)}
              onClick={(e) => {
                e.stopPropagation()
                onHotspotClick?.(h)
              }}
              onMouseEnter={(e) => {
                const rect = containerRef.current!.getBoundingClientRect()
                setTooltip({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top - 30,
                  text: h.title,
                })
              }}
              onMouseLeave={() => setTooltip(null)}
            >
              {isSelected && (
                <div
                  className="absolute rounded-full animate-ping"
                  style={{
                    width: size * 2.5,
                    height: size * 2.5,
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: color,
                    opacity: 0.3,
                  }}
                />
              )}
              <div
                className="rounded-full border-2 border-white shadow-lg cursor-pointer transition-transform hover:scale-125"
                style={{
                  width: size,
                  height: size,
                  backgroundColor: color,
                  boxShadow: `0 0 ${size / 2}px ${color}80`,
                }}
              />
            </div>
          )
        })}
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="absolute z-20 bg-ink/90 text-sand text-xs px-2 py-1 rounded pointer-events-none whitespace-nowrap font-body"
          style={{ left: tooltip.x, top: tooltip.y, transform: 'translateX(-50%)' }}
        >
          {tooltip.text}
        </div>
      )}

      {/* Add mode indicator */}
      {addMode && isAdmin && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-wave/90 text-white px-4 py-1.5 rounded-full text-sm font-body z-30">
          Clique para adicionar hotspot
        </div>
      )}

      {/* Zoom controls */}
      <div className="absolute bottom-4 right-4 flex gap-1 z-20">
        <button
          onClick={() => setZoom((z) => clamp(z + 0.2, 0.25, 4))}
          className="bg-ink2/80 backdrop-blur-sm text-sand w-8 h-8 rounded-lg flex items-center justify-center hover:bg-ocean transition-colors text-lg"
        >
          +
        </button>
        <button
          onClick={() => setZoom((z) => clamp(z - 0.2, 0.25, 4))}
          className="bg-ink2/80 backdrop-blur-sm text-sand w-8 h-8 rounded-lg flex items-center justify-center hover:bg-ocean transition-colors text-lg"
        >
          −
        </button>
        <button
          onClick={() => setZoom(1)}
          className="bg-ink2/80 backdrop-blur-sm text-sand/60 w-8 h-8 rounded-lg flex items-center justify-center hover:bg-ocean transition-colors text-xs font-body"
        >
          1:1
        </button>
      </div>
    </div>
  )
}
