'use client'

import { useRef, useState, useCallback } from 'react'
import type { FpHotspot, FpNavPin, Unit } from '@/lib/types'
import { STATUS_COLORS } from '@/lib/types'

interface Props {
  planUrl: string
  pins: FpHotspot[]
  navpins: FpNavPin[]
  units: Unit[]
  isAdmin?: boolean
  pinSize?: number
  onPinClick?: (pin: FpHotspot) => void
  onNavPinClick?: (pin: FpNavPin) => void
  onAddPin?: (x: number, y: number) => void
  onMovePin?: (id: string, x: number, y: number) => void
  addMode?: boolean
}

export default function FloorPlanViewer({
  planUrl, pins, navpins, units, isAdmin = false, pinSize = 32,
  onPinClick, onNavPinClick, onAddPin, onMovePin, addMode = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const isPanning = useRef(false)
  const panStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 })
  const isDraggingPin = useRef(false)
  const draggingPinId = useRef<string | null>(null)

  const getLiveStatus = useCallback((pin: FpHotspot) => {
    if (pin.unit_id) {
      const unit = units.find((u) => u.id === pin.unit_id)
      if (unit) return unit.status
    }
    return pin.status || 'avail'
  }, [units])

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-fppin]')) return
    isPanning.current = true
    panStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDraggingPin.current && draggingPinId.current && onMovePin) {
      const container = containerRef.current
      if (!container) return
      const rect = container.getBoundingClientRect()
      const imgEl = container.querySelector('img')
      if (!imgEl) return
      const imgRect = imgEl.getBoundingClientRect()
      const x = ((e.clientX - imgRect.left) / imgRect.width) * 100
      const y = ((e.clientY - imgRect.top) / imgRect.height) * 100
      onMovePin(draggingPinId.current, Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y)))
      return
    }
    if (isPanning.current) {
      setOffset({
        x: panStart.current.ox + (e.clientX - panStart.current.x),
        y: panStart.current.oy + (e.clientY - panStart.current.y),
      })
    }
  }

  const handleMouseUp = (e: React.MouseEvent) => {
    if (isDraggingPin.current) {
      isDraggingPin.current = false
      draggingPinId.current = null
      return
    }
    if (isPanning.current) {
      const dx = Math.abs(e.clientX - panStart.current.x)
      const dy = Math.abs(e.clientY - panStart.current.y)
      if (dx < 3 && dy < 3 && addMode && isAdmin && onAddPin) {
        const container = containerRef.current
        if (!container) return
        const imgEl = container.querySelector('img')
        if (!imgEl) return
        const imgRect = imgEl.getBoundingClientRect()
        const x = ((e.clientX - imgRect.left) / imgRect.width) * 100
        const y = ((e.clientY - imgRect.top) / imgRect.height) * 100
        if (x >= 0 && x <= 100 && y >= 0 && y <= 100) onAddPin(x, y)
      }
      isPanning.current = false
    }
  }

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    setScale((s) => Math.max(0.25, Math.min(4, s + (e.deltaY > 0 ? -0.1 : 0.1))))
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden"
      style={{ background: 'var(--bg)', cursor: addMode ? 'crosshair' : 'grab' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
    >
      <div style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: 'center center', transition: 'transform 0.1s ease-out' }}
        className="relative inline-block">
        <img src={planUrl} alt="Planta Baixa" className="max-w-full max-h-full select-none" draggable={false} />

        {/* Floor plan pins */}
        {pins.map((pin) => {
          const status = getLiveStatus(pin)
          const color = STATUS_COLORS[status] || STATUS_COLORS.avail
          return (
            <div
              key={pin.id}
              data-fppin
              className="absolute z-10 cursor-pointer transition-transform hover:scale-110"
              style={{ left: `${pin.x}%`, top: `${pin.y}%`, transform: 'translate(-50%, -50%)' }}
              onMouseDown={(e) => {
                if (!isAdmin) return
                e.stopPropagation()
                isDraggingPin.current = true
                draggingPinId.current = pin.id
              }}
              onClick={(e) => { e.stopPropagation(); if (!isDraggingPin.current) onPinClick?.(pin) }}
            >
              <div className="rounded-full border-2 border-white shadow-lg" style={{ width: pinSize, height: pinSize, backgroundColor: color, boxShadow: `0 0 8px ${color}80` }} />
              <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] whitespace-nowrap font-medium" style={{ color: 'var(--text)' }}>
                {pin.title}
              </div>
            </div>
          )
        })}

        {/* Floor plan nav pins */}
        {navpins.map((n) => (
          <div
            key={n.id}
            data-fppin
            className="absolute z-10 cursor-pointer"
            style={{ left: `${n.x}%`, top: `${n.y}%`, transform: 'translate(-50%, -50%)' }}
            onClick={(e) => { e.stopPropagation(); onNavPinClick?.(n) }}
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm shadow-lg" style={{ background: 'var(--ocean)' }}>
              {n.ico === 'floor' && n.floor_num ? n.floor_num : { 'arrow-up': '↑', 'arrow-down': '↓', eye: '👁', '360': '🔄' }[n.ico] || '→'}
            </div>
          </div>
        ))}
      </div>

      {/* Zoom controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1 z-20">
        <button onClick={() => setScale((s) => Math.min(4, s + 0.25))} className="w-8 h-8 rounded flex items-center justify-center text-sm font-bold" style={{ background: 'var(--bg2)', color: 'var(--text)', border: '1px solid var(--border)' }}>+</button>
        <button onClick={() => { setScale(1); setOffset({ x: 0, y: 0 }) }} className="w-8 h-8 rounded flex items-center justify-center text-xs font-bold" style={{ background: 'var(--bg2)', color: 'var(--text)', border: '1px solid var(--border)' }}>1:1</button>
        <button onClick={() => setScale((s) => Math.max(0.25, s - 0.25))} className="w-8 h-8 rounded flex items-center justify-center text-sm font-bold" style={{ background: 'var(--bg2)', color: 'var(--text)', border: '1px solid var(--border)' }}>-</button>
      </div>

      {addMode && isAdmin && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full text-sm text-white" style={{ background: 'rgba(19,152,196,.9)' }}>
          Clique para adicionar pin
        </div>
      )}
    </div>
  )
}
