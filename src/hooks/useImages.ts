'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { ProjectImage } from '@/lib/types'

export function useImages(projectId: string) {
  const [images, setImages] = useState<ProjectImage[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchImages = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('images')
      .select('*')
      .eq('project_id', projectId)
      .order('order_index', { ascending: true })
    setImages(data ?? [])
    setLoading(false)
  }, [projectId, supabase])

  useEffect(() => {
    if (projectId) fetchImages()
  }, [projectId, fetchImages])

  const uploadImage = async (
    file: File,
    name: string,
    imageType: 'panorama' | 'floorplan' = 'panorama'
  ) => {
    const key = `${projectId}/${Date.now()}-${file.name}`

    const { error: uploadErr } = await supabase.storage
      .from('project-images')
      .upload(key, file)

    if (uploadErr) {
      console.error('Upload error:', uploadErr)
      return null
    }

    const { data: { publicUrl } } = supabase.storage
      .from('project-images')
      .getPublicUrl(key)

    const maxOrder = images.length > 0
      ? Math.max(...images.map((i) => i.order_index))
      : -1

    const { data, error } = await supabase
      .from('images')
      .insert({
        project_id: projectId,
        name,
        storage_key: key,
        url: publicUrl,
        image_type: imageType,
        order_index: maxOrder + 1,
      })
      .select()
      .single()

    if (!error && data) {
      setImages((prev) => [...prev, data])
    }
    return data
  }

  const deleteImage = async (id: string, storageKey: string) => {
    await supabase.storage.from('project-images').remove([storageKey])
    const { error } = await supabase.from('images').delete().eq('id', id)
    if (!error) {
      setImages((prev) => prev.filter((i) => i.id !== id))
    }
    return !error
  }

  const updateImage = async (id: string, updates: Partial<Pick<ProjectImage, 'name' | 'order_index' | 'image_type'>>) => {
    const { data, error } = await supabase
      .from('images')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (!error && data) {
      setImages((prev) => prev.map((i) => (i.id === id ? data : i)))
    }
    return data
  }

  const panoramas = images.filter((i) => i.image_type === 'panorama')
  const floorplans = images.filter((i) => i.image_type === 'floorplan')

  return { images, panoramas, floorplans, loading, uploadImage, deleteImage, updateImage, refetch: fetchImages }
}
