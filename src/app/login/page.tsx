'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError('Email ou senha inválidos.')
      setLoading(false)
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink px-4">
      <div className="w-full max-w-md">
        {/* Logo / Brand */}
        <div className="text-center mb-10">
          <h1 className="font-display text-4xl font-bold text-sand tracking-wide">
            Seazone
          </h1>
          <p className="font-display text-lg text-wave mt-1 tracking-widest uppercase">
            360° Hotspot Manager
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-ink2 rounded-2xl p-8 shadow-2xl border border-ink3">
          <h2 className="font-display text-2xl text-sand mb-6 text-center">
            Entrar
          </h2>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm text-sand/70 mb-1.5 font-body">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
                className="w-full bg-ink3 border border-ink3 rounded-lg px-4 py-3 text-sand placeholder-sand/30 focus:outline-none focus:border-wave transition-colors font-body"
              />
            </div>

            <div>
              <label className="block text-sm text-sand/70 mb-1.5 font-body">
                Senha
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full bg-ink3 border border-ink3 rounded-lg px-4 py-3 text-sand placeholder-sand/30 focus:outline-none focus:border-wave transition-colors font-body"
              />
            </div>

            {error && (
              <p className="text-coral text-sm text-center">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ocean hover:bg-wave text-white font-body font-semibold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        </div>

        <p className="text-center text-sand/30 text-xs mt-8 font-body">
          Seazone &copy; {new Date().getFullYear()} — Todos os direitos reservados
        </p>
      </div>
    </div>
  )
}
