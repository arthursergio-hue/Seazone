'use client'

import { useRef, useEffect, useState, useCallback } from 'react'
import * as THREE from 'three'
import type { Hotspot, NavPin, Unit } from '@/lib/types'
import { STATUS_COLORS } from '@/lib/types'

interface PanoramaViewerProps {
  imageUrl: string
  hotspots: Hotspot[]
  navpins: NavPin[]
  units: Unit[]
  isAdmin?: boolean
  onHotspotClick?: (hotspot: Hotspot) => void
  onNavPinClick?: (navpin: NavPin) => void
  onAddHotspot?: (pitch: number, yaw: number) => void
  onMoveHotspot?: (id: string, pitch: number, yaw: number) => void
  selectedHotspotId?: string | null
  addMode?: boolean
}

function projectPinToScreen(
  pitch: number,
  yaw: number,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number
): { x: number; y: number; visible: boolean } {
  const phi = THREE.MathUtils.degToRad(90 - pitch)
  const theta = THREE.MathUtils.degToRad(yaw)
  const vector = new THREE.Vector3(
    500 * Math.sin(phi) * Math.cos(theta),
    500 * Math.cos(phi),
    500 * Math.sin(phi) * Math.sin(theta)
  )
  vector.project(camera)
  const x = (vector.x + 1) / 2 * width
  const y = -(vector.y - 1) / 2 * height
  const visible = vector.z < 1
  return { x, y, visible }
}

function screenToSpherePitchYaw(
  clientX: number,
  clientY: number,
  camera: THREE.PerspectiveCamera,
  rect: DOMRect
): { pitch: number; yaw: number } | null {
  const mouse = new THREE.Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1
  )
  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(mouse, camera)
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(499, 60, 40),
    new THREE.MeshBasicMaterial()
  )
  const hits = raycaster.intersectObject(sphere)
  if (!hits.length) return null
  const p = hits[0].point
  const yaw = THREE.MathUtils.radToDeg(Math.atan2(p.z, p.x))
  const pitch = THREE.MathUtils.radToDeg(Math.asin(p.y / 499))
  return { pitch, yaw }
}

const NAV_ICON_MAP: Record<string, string> = {
  'arrow-up': '↑', 'arrow-down': '↓', 'arrow-left': '←', 'arrow-right': '→',
  eye: '👁', floor: '🏢', door: '🚪', '360': '🔄',
}

export default function PanoramaViewer({
  imageUrl,
  hotspots,
  navpins,
  units,
  isAdmin = false,
  onHotspotClick,
  onNavPinClick,
  onAddHotspot,
  onMoveHotspot,
  selectedHotspotId,
  addMode = false,
}: PanoramaViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const sphereRef = useRef<THREE.Mesh | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [pinPositions, setPinPositions] = useState<Record<string, { x: number; y: number; visible: boolean }>>({})

  // Camera controls
  const isPointerDown = useRef(false)
  const pointerStart = useRef({ x: 0, y: 0 })
  const lon = useRef(0)
  const lat = useRef(0)
  const lonStart = useRef(0)
  const latStart = useRef(0)
  const fov = useRef(75)
  const isDraggingHotspot = useRef(false)
  const draggingId = useRef<string | null>(null)

  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null)

  // Get live status from unit
  const getLiveStatus = useCallback((h: Hotspot) => {
    if (h.unit_id) {
      const unit = units.find((u) => u.id === h.unit_id)
      if (unit) return unit.status
    }
    return h.status || 'avail'
  }, [units])

  // Initialize Three.js
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000)
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.setPixelRatio(window.devicePixelRatio)
    container.appendChild(renderer.domElement)

    const geometry = new THREE.SphereGeometry(500, 72, 40)
    geometry.scale(-1, 1, 1) // BackSide equivalent
    const material = new THREE.MeshBasicMaterial()
    const sphere = new THREE.Mesh(geometry, material)
    scene.add(sphere)

    sceneRef.current = scene
    cameraRef.current = camera
    rendererRef.current = renderer
    sphereRef.current = sphere

    // Load texture
    const loader = new THREE.TextureLoader()
    loader.load(imageUrl, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace
      material.map = texture
      material.needsUpdate = true
      setLoaded(true)
    })

    // Animation loop
    let animId: number
    const animate = () => {
      animId = requestAnimationFrame(animate)

      // Update camera rotation from lon/lat
      const phi = THREE.MathUtils.degToRad(90 - lat.current)
      const theta = THREE.MathUtils.degToRad(lon.current)
      camera.lookAt(
        500 * Math.sin(phi) * Math.cos(theta),
        500 * Math.cos(phi),
        500 * Math.sin(phi) * Math.sin(theta)
      )
      camera.fov = fov.current
      camera.updateProjectionMatrix()

      renderer.render(scene, camera)

      // Update pin positions
      const allPins: { id: string; pitch: number; yaw: number }[] = [
        ...hotspots.map((h) => ({ id: h.id, pitch: h.pitch, yaw: h.yaw })),
        ...navpins.map((n) => ({ id: `nav-${n.id}`, pitch: n.pitch, yaw: n.yaw })),
      ]
      const newPositions: Record<string, { x: number; y: number; visible: boolean }> = {}
      for (const pin of allPins) {
        newPositions[pin.id] = projectPinToScreen(pin.pitch, pin.yaw, camera, container.clientWidth, container.clientHeight)
      }
      setPinPositions(newPositions)
    }
    animate()

    // Resize handler
    const handleResize = () => {
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    const obs = new ResizeObserver(handleResize)
    obs.observe(container)

    return () => {
      cancelAnimationFrame(animId)
      obs.disconnect()
      renderer.dispose()
      geometry.dispose()
      material.dispose()
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [imageUrl]) // eslint-disable-line react-hooks/exhaustive-deps

  // Mouse handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-hotspot]') || (e.target as HTMLElement).closest('[data-navpin]')) return
    isPointerDown.current = true
    pointerStart.current = { x: e.clientX, y: e.clientY }
    lonStart.current = lon.current
    latStart.current = lat.current
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDraggingHotspot.current && draggingId.current && onMoveHotspot) {
      const container = containerRef.current
      const camera = cameraRef.current
      if (!container || !camera) return
      const rect = container.getBoundingClientRect()
      const result = screenToSpherePitchYaw(e.clientX, e.clientY, camera, rect)
      if (result) onMoveHotspot(draggingId.current, result.pitch, result.yaw)
      return
    }

    if (!isPointerDown.current) return
    const dx = e.clientX - pointerStart.current.x
    const dy = e.clientY - pointerStart.current.y
    lon.current = lonStart.current - dx * 0.2
    lat.current = Math.max(-85, Math.min(85, latStart.current + dy * 0.2))
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDraggingHotspot.current) {
      isDraggingHotspot.current = false
      draggingId.current = null
      return
    }

    if (isPointerDown.current) {
      const dx = Math.abs(e.clientX - pointerStart.current.x)
      const dy = Math.abs(e.clientY - pointerStart.current.y)
      // Click (not drag) — add hotspot
      if (dx < 3 && dy < 3 && addMode && isAdmin && onAddHotspot) {
        const container = containerRef.current
        const camera = cameraRef.current
        if (container && camera) {
          const rect = container.getBoundingClientRect()
          const result = screenToSpherePitchYaw(e.clientX, e.clientY, camera, rect)
          if (result) onAddHotspot(result.pitch, result.yaw)
        }
      }
      isPointerDown.current = false
    }
  }

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    fov.current = Math.max(40, Math.min(120, fov.current + (e.deltaY > 0 ? 3 : -3)))
  }

  const handleHotspotMouseDown = (e: React.MouseEvent, hotspot: Hotspot) => {
    if (!isAdmin) return
    e.stopPropagation()
    isDraggingHotspot.current = true
    draggingId.current = hotspot.id
  }

  return (
    <div
      ref={containerRef}
      className="panorama-container relative w-full h-full"
      style={{ background: 'var(--bg)', cursor: addMode ? 'crosshair' : 'grab' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* Hotspot pins */}
      {hotspots.map((h) => {
        const pos = pinPositions[h.id]
        if (!pos || !pos.visible) return null
        const isSelected = selectedHotspotId === h.id
        const status = getLiveStatus(h)
        const color = STATUS_COLORS[status] || STATUS_COLORS.avail
        const size = h.size || 26

        return (
          <div
            key={h.id}
            data-hotspot
            className="absolute z-10"
            style={{ left: pos.x, top: pos.y, transform: 'translate(-50%, -50%)' }}
            onMouseDown={(e) => handleHotspotMouseDown(e, h)}
            onClick={(e) => { e.stopPropagation(); if (!isDraggingHotspot.current) onHotspotClick?.(h) }}
            onMouseEnter={(e) => {
              const rect = containerRef.current!.getBoundingClientRect()
              setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top - 35, text: h.title })
            }}
            onMouseLeave={() => setTooltip(null)}
          >
            {isSelected && (
              <div className="absolute rounded-full animate-pulse-ring" style={{
                width: size * 2.5, height: size * 2.5, top: '50%', left: '50%',
                backgroundColor: color, opacity: 0.3,
              }} />
            )}
            <div
              className="rounded-full border-2 border-white shadow-lg cursor-pointer transition-transform hover:scale-125"
              style={{ width: size, height: size, backgroundColor: color, boxShadow: `0 0 ${size / 2}px ${color}80` }}
            />
          </div>
        )
      })}

      {/* Navigation pins */}
      {navpins.map((n) => {
        const pos = pinPositions[`nav-${n.id}`]
        if (!pos || !pos.visible) return null

        return (
          <div
            key={n.id}
            data-navpin
            className="absolute z-10 cursor-pointer"
            style={{ left: pos.x, top: pos.y, transform: 'translate(-50%, -50%)' }}
            onClick={(e) => { e.stopPropagation(); onNavPinClick?.(n) }}
          >
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-lg shadow-lg transition-transform hover:scale-110"
              style={{ background: 'rgba(11,92,122,0.85)', backdropFilter: 'blur(4px)' }}
            >
              {n.ico === 'floor' && n.floor_num ? n.floor_num : NAV_ICON_MAP[n.ico] || '→'}
            </div>
            {n.label && (
              <div className="absolute top-full mt-1 left-1/2 -translate-x-1/2 text-xs whitespace-nowrap px-2 py-0.5 rounded"
                style={{ background: 'rgba(0,0,0,.7)', color: 'white' }}>
                {n.label}
              </div>
            )}
          </div>
        )
      })}

      {/* Tooltip */}
      {tooltip && (
        <div className="absolute z-20 px-2 py-1 rounded text-xs pointer-events-none whitespace-nowrap"
          style={{ left: tooltip.x, top: tooltip.y, transform: 'translateX(-50%)', background: 'rgba(0,0,0,.8)', color: 'white' }}>
          {tooltip.text}
        </div>
      )}

      {/* Loading */}
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'var(--bg)' }}>
          <div style={{ color: 'var(--wave)' }} className="animate-pulse">Carregando panorama...</div>
        </div>
      )}

      {/* Add mode indicator */}
      {addMode && isAdmin && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full text-sm text-white"
          style={{ background: 'rgba(19,152,196,.9)' }}>
          Clique para adicionar hotspot
        </div>
      )}
    </div>
  )
}
