'use client'

import { useAuth } from '@/hooks/useAuth'
import ThemeSwitcher from './ThemeSwitcher'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface HeaderProps {
  breadcrumb?: { label: string; href?: string }[]
  showAdmin?: boolean
  onAdminClick?: () => void
}

export default function Header({ breadcrumb, showAdmin = true, onAdminClick }: HeaderProps) {
  const { profile, canEdit, signOut } = useAuth()
  const router = useRouter()

  const roleBadge = {
    admin: { label: 'Admin', bg: 'var(--coral)' },
    editor: { label: 'Editor', bg: 'var(--wave)' },
    user: { label: 'Viewer', bg: 'var(--text3)' },
  }

  const role = profile?.role || 'user'
  const badge = roleBadge[role]

  return (
    <header className="sticky top-0 z-40 px-4 py-3 flex items-center gap-4" style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)' }}>
      {/* Logo */}
      <Link href="/" className="font-bold text-lg tracking-tight" style={{ color: 'var(--ocean)' }}>
        seazone
      </Link>

      {/* Breadcrumb */}
      {breadcrumb && (
        <nav className="hidden sm:flex items-center gap-1 text-sm" style={{ color: 'var(--text3)' }}>
          {breadcrumb.map((item, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <span>›</span>}
              {item.href ? (
                <Link href={item.href} className="hover:underline" style={{ color: 'var(--text2)' }}>{item.label}</Link>
              ) : (
                <span style={{ color: 'var(--text)' }}>{item.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}

      <div className="flex-1" />

      {/* User info */}
      {profile && (
        <div className="flex items-center gap-3">
          <span className="text-sm hidden sm:block" style={{ color: 'var(--text2)' }}>
            {profile.name || profile.email}
          </span>
          <span className="badge text-[10px]" style={{ background: `${badge.bg}20`, color: badge.bg }}>
            {badge.label}
          </span>

          {canEdit && showAdmin && onAdminClick && (
            <button onClick={onAdminClick} className="btn-secondary text-xs py-1.5 px-3">
              Admin
            </button>
          )}

          <ThemeSwitcher />

          <button
            onClick={async () => { await signOut(); router.push('/login') }}
            className="text-xs py-1.5 px-3 rounded-lg transition-all"
            style={{ color: 'var(--text3)' }}
          >
            Sair
          </button>
        </div>
      )}
    </header>
  )
}
