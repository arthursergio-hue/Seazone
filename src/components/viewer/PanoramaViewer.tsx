'use client'

import { useRef, useEffect, useState, useCallback } from 'react'
import type { Hotspot } from '@/lib/types'
import { STATUS_COLORS } from '@/lib/types'
import { clamp } from '@/lib/utils'

interface PanoramaViewerProps {
  imageUrl: string
  hotspots: Hotspot[]
  isAdmin?: boolean
  onHotspotClick?: (hotspot: Hotspot) => void
  onAddHotspot?: (x: number, y: number) => void
  onMoveHotspot?: (id: string, x: number, y: number) => void
  selectedHotspotId?: string | null
  addMode?: boolean
}

export default function PanoramaViewer({
  imageUrl,
  hotspots,
  isAdmin = false,
  onHotspotClick,
  onAddHotspot,
  onMoveHotspot,
  selectedHotspotId,
  addMode = false,
}: PanoramaViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const [loaded, setLoaded] = useState(false)

  // Panorama orbital state
  const [lon, setLon] = useState(0)
  const [lat, setLat] = useState(0)
  const [fov, setFov] = useState(75)
  const isDraggingPano = useRef(false)
  const dragStart = useRef({ x: 0, y: 0, lon: 0, lat: 0 })

  // Hotspot drag state
  const isDraggingHotspot = useRef(false)
  const draggingHotspotId = useRef<string | null>(null)
  const hotspotDragStart = useRef({ mouseX: 0, mouseY: 0, hx: 0, hy: 0 })

  // Tooltip
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null)

  // Load image
  useEffect(() => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      imageRef.current = img
      setLoaded(true)
    }
    img.src = imageUrl
  }, [imageUrl])

  // Render panorama as equirectangular projection
  const render = useCallback(() => {
    const canvas = canvasRef.current
    const img = imageRef.current
    if (!canvas || !img) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const container = containerRef.current
    if (!container) return

    canvas.width = container.clientWidth
    canvas.height = container.clientHeight

    // Simple equirectangular pan: map lon to source x offset
    const imgW = img.naturalWidth
    const imgH = img.naturalHeight

    // FOV determines how much of the image we see
    const fovFraction = fov / 360
    const viewW = imgW * fovFraction
    const fovFractionV = (fov / 360) * (canvas.height / canvas.width)
    const viewH = imgH * fovFractionV

    // lon maps to horizontal offset, lat maps to vertical offset
    const srcX = ((lon % 360 + 360) % 360 / 360) * imgW - viewW / 2
    const srcY = (0.5 - lat / 180) * imgH - viewH / 2

    // Clear
    ctx.fillStyle = '#0B1926'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Draw potentially wrapping panorama
    const drawSlice = (sx: number, sw: number, dx: number, dw: number) => {
      const sy = clamp(srcY, 0, imgH - 1)
      const sh = clamp(viewH, 1, imgH - sy)
      const dyRatio = (sy - srcY) / viewH
      const dhRatio = sh / viewH

      if (sw > 0 && sh > 0) {
        ctx.drawImage(
          img,
          clamp(sx, 0, imgW - 1), sy,
          Math.min(sw, imgW - clamp(sx, 0, imgW - 1)), sh,
          dx, dyRatio * canvas.height,
          dw, dhRatio * canvas.height
        )
      }
    }

    // Handle horizontal wrapping
    if (srcX < 0) {
      // Wraps left
      const wrapW = -srcX
      const wrapDW = (wrapW / viewW) * canvas.width
      drawSlice(imgW + srcX, wrapW, 0, wrapDW)
      drawSlice(0, viewW - wrapW, wrapDW, canvas.width - wrapDW)
    } else if (srcX + viewW > imgW) {
      // Wraps right
      const mainW = imgW - srcX
      const mainDW = (mainW / viewW) * canvas.width
      drawSlice(srcX, mainW, 0, mainDW)
      drawSlice(0, viewW - mainW, mainDW, canvas.width - mainDW)
    } else {
      drawSlice(srcX, viewW, 0, canvas.width)
    }
  }, [lon, lat, fov])

  useEffect(() => {
    if (loaded) {
      render()
    }
  }, [loaded, render])

  // Resize observer
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const obs = new ResizeObserver(() => render())
    obs.observe(container)
    return () => obs.disconnect()
  }, [render])

  // Convert screen coords to panorama degrees
  const screenToLonLat = useCallback((clientX: number, clientY: number) => {
    const container = containerRef.current
    if (!container) return { pLon: 0, pLat: 0 }

    const rect = container.getBoundingClientRect()
    const nx = (clientX - rect.left) / rect.width   // 0..1
    const ny = (clientY - rect.top) / rect.height    // 0..1

    const fovFraction = fov / 360
    const pLon = lon + (nx - 0.5) * fovFraction * 360
    const fovFractionV = (fov / 360) * (rect.height / rect.width)
    const pLat = lat - (ny - 0.5) * fovFractionV * 180

    return { pLon: ((pLon % 360) + 360) % 360, pLat: clamp(pLat, -85, 85) }
  }, [lon, lat, fov])

  // Convert panorama degrees back to screen position (0..100%)
  const lonLatToScreen = useCallback((hLon: number, hLat: number) => {
    const container = containerRef.current
    if (!container) return { sx: -100, sy: -100 }

    const fovFraction = fov / 360
    const fovFractionV = (fov / 360) * (container.clientHeight / container.clientWidth)

    // Horizontal
    let dLon = hLon - lon
    if (dLon > 180) dLon -= 360
    if (dLon < -180) dLon += 360
    const nx = 0.5 + dLon / (fovFraction * 360)

    // Vertical
    const dLat = hLat - lat
    const ny = 0.5 - dLat / (fovFractionV * 180)

    return { sx: nx * 100, sy: ny * 100 }
  }, [lon, lat, fov])

  // Panorama drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (isDraggingHotspot.current) return

    // Check if click is on a hotspot
    const target = e.target as HTMLElement
    if (target.closest('[data-hotspot]')) return

    isDraggingPano.current = true
    dragStart.current = { x: e.clientX, y: e.clientY, lon, lat }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    const container = containerRef.current
    if (!container) return

    if (isDraggingPano.current) {
      const dx = e.clientX - dragStart.current.x
      const dy = e.clientY - dragStart.current.y
      const rect = container.getBoundingClientRect()

      const fovFraction = fov / 360
      const newLon = dragStart.current.lon - (dx / rect.width) * fovFraction * 360
      const fovFractionV = (fov / 360) * (rect.height / rect.width)
      const newLat = dragStart.current.lat + (dy / rect.height) * fovFractionV * 180

      setLon(((newLon % 360) + 360) % 360)
      setLat(clamp(newLat, -85, 85))
    }

    if (isDraggingHotspot.current && draggingHotspotId.current && onMoveHotspot) {
      const { pLon, pLat } = screenToLonLat(e.clientX, e.clientY)
      onMoveHotspot(draggingHotspotId.current, pLon, pLat)
    }
  }

  const handleMouseUp = (e: React.MouseEvent) => {
    if (isDraggingHotspot.current) {
      isDraggingHotspot.current = false
      draggingHotspotId.current = null
      return
    }

    if (isDraggingPano.current) {
      const dx = Math.abs(e.clientX - dragStart.current.x)
      const dy = Math.abs(e.clientY - dragStart.current.y)

      // If barely moved, it's a click — add hotspot
      if (dx < 3 && dy < 3 && addMode && isAdmin && onAddHotspot) {
        const { pLon, pLat } = screenToLonLat(e.clientX, e.clientY)
        onAddHotspot(pLon, pLat)
      }

      isDraggingPano.current = false
    }
  }

  // Zoom with scroll
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    setFov((prev) => clamp(prev + (e.deltaY > 0 ? 3 : -3), 20, 120))
  }

  // Hotspot drag start
  const handleHotspotMouseDown = (e: React.MouseEvent, hotspot: Hotspot) => {
    if (!isAdmin) return
    e.stopPropagation()
    isDraggingHotspot.current = true
    draggingHotspotId.current = hotspot.id
    hotspotDragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      hx: hotspot.x,
      hy: hotspot.y,
    }
  }

  return (
    <div
      ref={containerRef}
      className="panorama-container relative w-full h-full bg-ink"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
      style={{ cursor: addMode ? 'crosshair' : isDraggingPano.current ? 'grabbing' : 'grab' }}
    >
      <canvas ref={canvasRef} className="w-full h-full" />

      {/* Hotspot pins overlay */}
      {hotspots.map((h) => {
        const { sx, sy } = lonLatToScreen(h.x, h.y)
        // Only show if in view
        if (sx < -10 || sx > 110 || sy < -10 || sy > 110) return null

        const isSelected = selectedHotspotId === h.id
        const size = h.size || 12
        const color = STATUS_COLORS[h.status] || STATUS_COLORS.avail

        return (
          <div
            key={h.id}
            data-hotspot
            className="absolute z-10"
            style={{
              left: `${sx}%`,
              top: `${sy}%`,
              transform: 'translate(-50%, -50%)',
            }}
            onMouseDown={(e) => handleHotspotMouseDown(e, h)}
            onClick={(e) => {
              e.stopPropagation()
              if (!isDraggingHotspot.current) onHotspotClick?.(h)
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
            {/* Pulse ring for selected */}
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
            {/* Pin dot */}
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

      {/* Tooltip */}
      {tooltip && (
        <div
          className="absolute z-20 bg-ink/90 text-sand text-xs px-2 py-1 rounded pointer-events-none whitespace-nowrap font-body"
          style={{ left: tooltip.x, top: tooltip.y, transform: 'translateX(-50%)' }}
        >
          {tooltip.text}
        </div>
      )}

      {/* Loading */}
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-ink">
          <div className="text-wave animate-pulse font-body">Carregando panorama...</div>
        </div>
      )}

      {/* Add mode indicator */}
      {addMode && isAdmin && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-wave/90 text-white px-4 py-1.5 rounded-full text-sm font-body z-30">
          Clique para adicionar hotspot
        </div>
      )}
    </div>
  )
}
