import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useMyMembership } from '../../lib/useMyMembership'
import type { Tables } from '../../lib/database.types'

export type ChecklistItem = Tables<'checklist_items'>

export function useChecklistPanel() {
  const { data: me } = useMyMembership()
  const spaceId = me?.space_id ?? null
  const qc = useQueryClient()
  const qk = ['checklist', spaceId] as const

  // ── Query ──────────────────────────────────────────────────────────────────
  const { data: items = [], isLoading } = useQuery({
    queryKey: qk,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('checklist_items')
        .select('*')
        .eq('space_id', spaceId!)
        .order('sort_order')
      if (error) throw error
      return data as ChecklistItem[]
    },
    enabled: !!spaceId,
  })

  // ── Realtime ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!spaceId) return
    const channel = supabase
      .channel(`checklist:${spaceId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'checklist_items',
        filter: `space_id=eq.${spaceId}`,
      }, () => qc.invalidateQueries({ queryKey: qk }))
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [spaceId]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Toggle ─────────────────────────────────────────────────────────────────
  const toggle = useMutation({
    mutationFn: async ({ id, isDone }: { id: string; isDone: boolean }) => {
      const { error } = await supabase
        .from('checklist_items')
        .update({ is_done: isDone, done_by: isDone ? (me?.id ?? null) : null, updated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
    },
    onMutate: async ({ id, isDone }) => {
      await qc.cancelQueries({ queryKey: qk })
      const prev = qc.getQueryData<ChecklistItem[]>(qk)
      qc.setQueryData<ChecklistItem[]>(qk, old =>
        (old ?? []).map(item => item.id === id ? { ...item, is_done: isDone } : item)
      )
      return { prev }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk, ctx.prev)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk }),
  })

  // ── Add ────────────────────────────────────────────────────────────────────
  const add = useMutation({
    mutationFn: async ({ label, parentId }: { label: string; parentId?: string }) => {
      if (!spaceId) throw new Error('No space')
      // Unix seconds fit in INT4 and are monotonically increasing for sort
      const sort_order = Math.floor(Date.now() / 1000)
      const { error } = await supabase.from('checklist_items').insert({
        space_id: spaceId,
        label,
        parent_id: parentId ?? null,
        sort_order,
        created_by: me?.id ?? null,
      })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk }),
  })

  // ── Delete ─────────────────────────────────────────────────────────────────
  const del = useMutation({
    mutationFn: async (id: string) => {
      // ON DELETE CASCADE handles children automatically
      const { error } = await supabase.from('checklist_items').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk }),
  })

  // ── Derived data ───────────────────────────────────────────────────────────
  const topLevel = items.filter(i => !i.parent_id)
  const childrenOf = (id: string) => items.filter(i => i.parent_id === id)

  return { items, topLevel, childrenOf, isLoading, toggle, add, del }
}
