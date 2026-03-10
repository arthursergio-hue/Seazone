'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import type { ThemeId } from './types'

interface ThemeContextType {
  theme: ThemeId
  setTheme: (t: ThemeId) => void
}

const ThemeContext = createContext<ThemeContextType>({ theme: 'light', setTheme: () => {} })

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>('light')

  useEffect(() => {
    const saved = localStorage.getItem('sz-theme') as ThemeId | null
    if (saved) setThemeState(saved)
  }, [])

  const setTheme = (t: ThemeId) => {
    setThemeState(t)
    localStorage.setItem('sz-theme', t)
  }

  useEffect(() => {
    document.body.className = `theme-${theme}`
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)
