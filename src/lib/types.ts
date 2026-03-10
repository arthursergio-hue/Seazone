export type UnitStatus = 'avail' | 'reserv' | 'sold' | 'custom'
export type HotspotStatus = UnitStatus
export type UserRole = 'admin' | 'editor' | 'user'
export type ThemeId = 'light' | 'dark-ocean' | 'midnight' | 'forest' | 'sunset' | 'gold'

export interface Project {
  id: string
  name: string
  loc: string | null
  description: string | null
  img: string | null
  cover_url: string | null
  status: string | null
  wa: string | null
  user_id: string | null
  created_at: string
  updated_at: string
}

export interface Unit {
  id: string
  project_id: string
  name: string
  status: UnitStatus
  capacity: string | null
  price: string | null
  area: string | null
  floor: string | null
  view: string | null
  description: string | null
  plan: string | null
  panorama_image_id: string | null
  created_at: string
  updated_at: string
}

export interface ProjectImage {
  id: string
  project_id: string
  name: string
  type: string
  url: string | null
  storage_key: string | null
  image_type: 'panorama' | 'floorplan'
  unit_id: string | null
  order_index: number
  created_at: string
}

export interface Hotspot {
  id: string
  image_id: string
  project_id: string
  pitch: number
  yaw: number
  x: number
  y: number
  title: string
  status: UnitStatus
  unit_id: string | null
  size: number
  floor: string | null
  area: string | null
  capacity: string | null
  price: string | null
  view: string | null
  description: string | null
  link: string | null
  target_image_id: string | null
  order_index: number
  created_at: string
  updated_at: string
}

export interface Floorplan {
  id: string
  project_id: string
  name: string
  url: string | null
  storage_key: string | null
  created_at: string
}

export interface FpHotspot {
  id: string
  project_id: string
  floorplan_id: string
  x: number
  y: number
  title: string
  status: UnitStatus
  unit_id: string | null
  created_at: string
}

export interface NavPin {
  id: string
  image_id: string
  project_id: string
  label: string | null
  target: string | null
  ico: string
  floor_num: string | null
  pitch: number
  yaw: number
  created_at: string
}

export interface FpNavPin {
  id: string
  project_id: string
  floorplan_id: string
  x: number
  y: number
  label: string | null
  target: string | null
  ico: string
  floor_num: string | null
  created_at: string
}

export interface UserProfile {
  id: string
  name: string | null
  email: string
  role: UserRole
  active: boolean
  theme: string | null
  created_at: string
}

export interface PendingRequest {
  id: string
  name: string
  email: string
  company: string | null
  role: string
  type: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

export interface AppConfig {
  id: number
  cat_title: string
  cat_sub: string
  theme: ThemeId
  allowed_domain: string
  google_client_id: string | null
}

export const STATUS_COLORS: Record<UnitStatus, string> = {
  avail: '#28B370',
  reserv: '#C49535',
  sold: '#D9573A',
  custom: '#1398C4',
}

export const STATUS_LABELS: Record<UnitStatus, string> = {
  avail: 'Disponível',
  reserv: 'Reservado',
  sold: 'Vendido',
  custom: 'Personalizado',
}

export const THEME_NAMES: Record<ThemeId, string> = {
  light: 'Claro',
  'dark-ocean': 'Oceano Escuro',
  midnight: 'Meia-Noite',
  forest: 'Floresta',
  sunset: 'Pôr do Sol',
  gold: 'Dourado',
}

export const NAV_ICONS: Record<string, string> = {
  'arrow-up': '↑',
  'arrow-down': '↓',
  'arrow-left': '←',
  'arrow-right': '→',
  eye: '👁',
  floor: '🏢',
  door: '🚪',
  '360': '🔄',
}
