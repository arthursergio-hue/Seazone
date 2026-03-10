'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Unit } from '@/lib/types'

export function useUnits(projectId?: string) {
  const [units, setUnits] = useState<Unit[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchUnits = useCallback(async () => {
    setLoading(true)
    let q = supabase.from('units').select('*').order('name')
    if (projectId) q = q.eq('project_id', projectId)
    const { data } = await q
    setUnits(data ?? [])
    setLoading(false)
  }, [projectId, supabase])

  useEffect(() => {
    fetchUnits()
  }, [fetchUnits])

  // Realtime
  useEffect(() => {
    const channel = supabase
      .channel('units-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'units' }, () => fetchUnits())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [supabase, fetchUnits])

  const createUnit = async (unit: Partial<Unit>) => {
    const { data, error } = await supabase.from('units').insert(unit).select().single()
    if (!error && data) setUnits((prev) => [...prev, data])
    return data
  }

  const updateUnit = async (id: string, updates: Partial<Unit>) => {
    const { data, error } = await supabase
      .from('units')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (!error && data) setUnits((prev) => prev.map((u) => (u.id === id ? data : u)))
    return data
  }

  const deleteUnit = async (id: string) => {
    const { error } = await supabase.from('units').delete().eq('id', id)
    if (!error) setUnits((prev) => prev.filter((u) => u.id !== id))
    return !error
  }

  return { units, loading, createUnit, updateUnit, deleteUnit, refetch: fetchUnits }
}
