'use client'

import type { HotspotStatus } from '@/lib/types'
import { STATUS_COLORS, STATUS_LABELS } from '@/lib/types'

interface StatusBadgeProps {
  status: HotspotStatus
  size?: 'sm' | 'md'
}

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const color = STATUS_COLORS[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-body font-medium ${
        size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1'
      }`}
      style={{ backgroundColor: `${color}20`, color }}
    >
      <span
        className="rounded-full"
        style={{ width: size === 'sm' ? 6 : 8, height: size === 'sm' ? 6 : 8, backgroundColor: color }}
      />
      {STATUS_LABELS[status]}
    </span>
  )
}
