import { STATUS_COLORS, STATUS_LABELS, type UnitStatus } from '@/lib/types'

interface Props {
  status: UnitStatus
  size?: 'sm' | 'md'
}

export default function StatusBadge({ status, size = 'sm' }: Props) {
  const color = STATUS_COLORS[status] || STATUS_COLORS.avail
  const label = STATUS_LABELS[status] || status

  return (
    <span
      className={`badge ${size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1'}`}
      style={{ background: `${color}20`, color }}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5" style={{ background: color }} />
      {label}
    </span>
  )
}
