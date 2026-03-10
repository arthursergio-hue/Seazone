'use client'

import { useTheme } from '@/lib/ThemeContext'
import { THEME_NAMES, type ThemeId } from '@/lib/types'
import { useState } from 'react'

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:opacity-80"
        style={{ background: 'var(--bg3)' }}
        title="Trocar tema"
      >
        <span className="text-sm">🎨</span>
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 card p-2 min-w-[160px] shadow-xl animate-fadeIn">
          {(Object.entries(THEME_NAMES) as [ThemeId, string][]).map(([id, name]) => (
            <button
              key={id}
              onClick={() => { setTheme(id); setOpen(false) }}
              className="w-full text-left px-3 py-2 rounded-lg text-sm transition-all hover:opacity-80 flex items-center gap-2"
              style={{
                background: theme === id ? 'var(--ocean)' : 'transparent',
                color: theme === id ? 'white' : 'var(--text)',
              }}
            >
              <span className="w-3 h-3 rounded-full" style={{
                background: id === 'light' ? '#F0F4F8' : id === 'dark-ocean' ? '#08111A' : id === 'midnight' ? '#0F0A1A' : id === 'forest' ? '#0A1A10' : id === 'sunset' ? '#1A0F08' : '#1A1508',
                border: '1px solid rgba(128,128,128,.3)',
              }} />
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
