'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Hotspot } from '@/lib/types'

export function useHotspots(imageId: string | null, projectId: string) {
  const [hotspots, setHotspots] = useState<Hotspot[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchHotspots = useCallback(async () => {
    if (!imageId) {
      setHotspots([])
      setLoading(false)
      return
    }
    setLoading(true)
    const { data } = await supabase
      .from('hotspots')
      .select('*')
      .eq('image_id', imageId)
      .order('order_index', { ascending: true })
    setHotspots(data ?? [])
    setLoading(false)
  }, [imageId, supabase])

  useEffect(() => {
    fetchHotspots()
  }, [fetchHotspots])

  // Realtime subscription
  useEffect(() => {
    if (!imageId) return

    const channel = supabase
      .channel(`hotspots-${imageId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'hotspots',
          filter: `image_id=eq.${imageId}`,
        },
        () => {
          fetchHotspots()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [imageId, supabase, fetchHotspots])

  const createHotspot = async (hotspot: Omit<Hotspot, 'id' | 'created_at' | 'updated_at'>) => {
    const { data, error } = await supabase
      .from('hotspots')
      .insert(hotspot)
      .select()
      .single()

    if (!error && data) {
      setHotspots((prev) => [...prev, data])
    }
    return data
  }

  const updateHotspot = async (id: string, updates: Partial<Hotspot>) => {
    const { data, error } = await supabase
      .from('hotspots')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (!error && data) {
      setHotspots((prev) => prev.map((h) => (h.id === id ? data : h)))
    }
    return data
  }

  const deleteHotspot = async (id: string) => {
    const { error } = await supabase.from('hotspots').delete().eq('id', id)
    if (!error) {
      setHotspots((prev) => prev.filter((h) => h.id !== id))
    }
    return !error
  }

  return { hotspots, loading, createHotspot, updateHotspot, deleteHotspot, refetch: fetchHotspots }
}
