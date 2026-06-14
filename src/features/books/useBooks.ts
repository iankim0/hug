import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useMyMembership } from '../../lib/useMyMembership'
import type { Tables } from '../../lib/database.types'

export type Book = Tables<'books'>
export type Member = { id: string; name: string; color: string; emoji: string }

const STATUS_CYCLE: Record<Book['status'], Book['status']> = {
  'to-read': 'reading',
  'reading': 'done',
  'done': 'to-read',
}

export { STATUS_CYCLE }

export function useBooksPanel() {
  const { data: me } = useMyMembership()
  const spaceId = me?.space_id ?? null
  const qc = useQueryClient()
  const qk = ['books', spaceId] as const

  const { data: books = [], isLoading } = useQuery({
    queryKey: qk,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('books').select('*').eq('space_id', spaceId!).order('sort_order')
      if (error) throw error
      return data as Book[]
    },
    enabled: !!spaceId,
  })

  const { data: members = [] } = useQuery({
    queryKey: ['spaceMembers', spaceId],
    queryFn: async () => {
      const { data } = await supabase
        .from('members').select('id, name, color, emoji').eq('space_id', spaceId!)
      return (data ?? []) as Member[]
    },
    enabled: !!spaceId,
    staleTime: Infinity,
  })
  const memberById = Object.fromEntries(members.map(m => [m.id, m]))

  useEffect(() => {
    if (!spaceId) return
    const ch = supabase.channel(`books:${spaceId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'books', filter: `space_id=eq.${spaceId}` },
        () => qc.invalidateQueries({ queryKey: qk }))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [spaceId]) // eslint-disable-line react-hooks/exhaustive-deps

  const addBook = useMutation({
    mutationFn: async ({ title, author }: { title: string; author: string }) => {
      if (!spaceId || !me) throw new Error('No space')
      const { error } = await supabase.from('books').insert({
        space_id: spaceId,
        title, author,
        status: 'to-read',
        sort_order: Math.floor(Date.now() / 1000),
        created_by: me.id,
      })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk }),
  })

  const updateBook = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Pick<Book, 'status' | 'reader' | 'both_reading'>> }) => {
      const { error } = await supabase
        .from('books').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id)
      if (error) throw error
    },
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: qk })
      const prev = qc.getQueryData<Book[]>(qk)
      qc.setQueryData<Book[]>(qk, old => (old ?? []).map(b => b.id === id ? { ...b, ...patch } : b))
      return { prev }
    },
    onError: (_e, _v, ctx) => { if (ctx?.prev) qc.setQueryData(qk, ctx.prev) },
    onSettled: () => qc.invalidateQueries({ queryKey: qk }),
  })

  const deleteBook = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('books').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk }),
  })

  const byStatus = (status: Book['status']) => books.filter(b => b.status === status)

  return { books, byStatus, members, memberById, me, isLoading, addBook, updateBook, deleteBook }
}
