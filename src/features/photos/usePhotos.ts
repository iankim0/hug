import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useMyMembership } from '../../lib/useMyMembership'
import type { Tables } from '../../lib/database.types'

export type Photo = Tables<'photos'>

export function photoPublicUrl(storagePath: string) {
  return supabase.storage.from('photos').getPublicUrl(storagePath).data.publicUrl
}

export function usePhotosPanel() {
  const { data: me } = useMyMembership()
  const spaceId = me?.space_id ?? null
  const qc = useQueryClient()
  const qk = ['photos', spaceId] as const

  const { data: photos = [], isLoading } = useQuery({
    queryKey: qk,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('photos')
        .select('*')
        .eq('space_id', spaceId!)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data as Photo[]
    },
    enabled: !!spaceId,
  })

  useEffect(() => {
    if (!spaceId) return
    const ch = supabase.channel(`photos:${spaceId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'photos', filter: `space_id=eq.${spaceId}` },
        () => qc.invalidateQueries({ queryKey: qk }))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [spaceId]) // eslint-disable-line react-hooks/exhaustive-deps

  const upload = useMutation({
    mutationFn: async ({ file, caption }: { file: File; caption: string }) => {
      if (!spaceId || !me) throw new Error('No space')
      const ext = file.name.split('.').pop() ?? 'jpg'
      const storagePath = `${spaceId}/${crypto.randomUUID()}.${ext}`
      const { error: uploadErr } = await supabase.storage.from('photos').upload(storagePath, file)
      if (uploadErr) throw uploadErr
      const { error: insertErr } = await supabase.from('photos').insert({
        space_id: spaceId,
        storage_path: storagePath,
        caption: caption.trim() || null,
        created_by: me.id,
      })
      if (insertErr) {
        await supabase.storage.from('photos').remove([storagePath])
        throw insertErr
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk }),
  })

  const deletePhoto = useMutation({
    mutationFn: async (photo: Photo) => {
      const { error: dbErr } = await supabase.from('photos').delete().eq('id', photo.id)
      if (dbErr) throw dbErr
      await supabase.storage.from('photos').remove([photo.storage_path])
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk }),
  })

  return { photos, isLoading, me, upload, deletePhoto }
}
