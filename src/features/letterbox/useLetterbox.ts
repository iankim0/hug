import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useMyMembership } from '../../lib/useMyMembership'
import type { Tables, TablesInsert } from '../../lib/database.types'

export type Letter = Tables<'letterbox_items'>
export type Member = { id: string; name: string; color: string; emoji: string }

export type NewLetter = Pick<TablesInsert<'letterbox_items'>, 'title' | 'body' | 'link' | 'image_urls'>

export function useLetterboxPanel() {
  const { data: me } = useMyMembership()
  const spaceId = me?.space_id ?? null
  const qc = useQueryClient()
  const qk = ['letterbox', spaceId] as const
  const membersQk = ['spaceMembers', spaceId] as const

  // ── Letters query ──────────────────────────────────────────────────────────
  const { data: letters = [], isLoading } = useQuery({
    queryKey: qk,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('letterbox_items')
        .select('*')
        .eq('space_id', spaceId!)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data as Letter[]
    },
    enabled: !!spaceId,
  })

  // ── Members query (for author display) ────────────────────────────────────
  const { data: membersArr = [] } = useQuery({
    queryKey: membersQk,
    queryFn: async () => {
      const { data } = await supabase
        .from('members')
        .select('id, name, color, emoji')
        .eq('space_id', spaceId!)
      return (data ?? []) as Member[]
    },
    enabled: !!spaceId,
    staleTime: Infinity,
  })
  const memberById = Object.fromEntries(membersArr.map(m => [m.id, m]))

  // ── Realtime ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!spaceId) return
    const ch = supabase
      .channel(`letterbox:${spaceId}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'letterbox_items',
        filter: `space_id=eq.${spaceId}`,
      }, () => qc.invalidateQueries({ queryKey: qk }))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [spaceId]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Send letter ────────────────────────────────────────────────────────────
  const send = useMutation({
    mutationFn: async ({
      fields,
      imageFile,
    }: {
      fields: NewLetter
      imageFile: File | null
    }) => {
      if (!spaceId || !me) throw new Error('No space')

      let imagePaths: string[] = []
      if (imageFile) {
        const ext = imageFile.name.split('.').pop() ?? 'jpg'
        const path = `${spaceId}/${crypto.randomUUID()}.${ext}`
        const { data: upload, error: uploadErr } = await supabase.storage
          .from('letters')
          .upload(path, imageFile, { contentType: imageFile.type })
        if (uploadErr) throw uploadErr
        imagePaths = [upload.path]
      }

      const { error } = await supabase.from('letterbox_items').insert({
        space_id: spaceId,
        author: me.id,
        title: fields.title || null,
        body: fields.body || null,
        link: fields.link || null,
        image_urls: imagePaths.length > 0 ? imagePaths : null,
      })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk }),
  })

  // ── Delete letter ──────────────────────────────────────────────────────────
  const del = useMutation({
    mutationFn: async (letter: Letter) => {
      // Remove images from storage first
      const paths = getImagePaths(letter.image_urls)
      if (paths.length > 0) {
        await supabase.storage.from('letters').remove(paths)
      }
      const { error } = await supabase.from('letterbox_items').delete().eq('id', letter.id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk }),
  })

  return { letters, memberById, me, isLoading, send, del }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getImagePaths(imageUrls: unknown): string[] {
  if (!Array.isArray(imageUrls)) return []
  return imageUrls.filter((u): u is string => typeof u === 'string')
}

export function imagePublicUrl(path: string): string {
  return supabase.storage.from('letters').getPublicUrl(path).data.publicUrl
}
