export type HotspotStatus = 'avail' | 'reserv' | 'sold' | 'custom'

export interface Project {
  id: string
  name: string
  description: string | null
  cover_url: string | null
  created_at: string
  updated_at: string
  user_id: string
}

export interface ProjectImage {
  id: string
  project_id: string
  name: string
  storage_key: string
  url: string | null
  image_type: 'panorama' | 'floorplan'
  order_index: number
  created_at: string
}

export interface Hotspot {
  id: string
  image_id: string
  project_id: string
  x: number
  y: number
  title: string
  status: HotspotStatus
  floor: string | null
  area: string | null
  capacity: string | null
  price: string | null
  view: string | null
  description: string | null
  link: string | null
  target_image_id: string | null
  size: number
  order_index: number
  created_at: string
  updated_at: string
}

export interface Unit {
  id: string
  project_id: string
  name: string
  capacity: string | null
  price: string | null
  status: HotspotStatus
  floor: string | null
  area: string | null
  view: string | null
  description: string | null
  panorama_image_id: string | null
  created_at: string
  updated_at: string
}

export interface UserProfile {
  id: string
  email: string
  role: 'admin' | 'user'
  created_at: string
}

export const STATUS_COLORS: Record<HotspotStatus, string> = {
  avail: '#27B67A',
  reserv: '#C8963C',
  sold: '#E05C3A',
  custom: '#15A0CC',
}

export const STATUS_LABELS: Record<HotspotStatus, string> = {
  avail: 'Disponível',
  reserv: 'Reservado',
  sold: 'Vendido',
  custom: 'Personalizado',
}
