import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useMyMembership } from '../../lib/useMyMembership'
import type { Tables } from '../../lib/database.types'

export type Scoreboard = Tables<'scoreboards'>
export type Entry = Tables<'scoreboard_entries'>
export type Member = { id: string; name: string; color: string; emoji: string }

export function useScoreboardsPanel() {
  const { data: me } = useMyMembership()
  const spaceId = me?.space_id ?? null
  const qc = useQueryClient()
  const bQk = ['scoreboards', spaceId] as const
  const eQk = ['scoreboard_entries', spaceId] as const

  // ── Scoreboards ────────────────────────────────────────────────────────────
  const { data: boards = [], isLoading } = useQuery({
    queryKey: bQk,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scoreboards').select('*').eq('space_id', spaceId!).order('created_at')
      if (error) throw error
      return data as Scoreboard[]
    },
    enabled: !!spaceId,
  })

  // ── Entries ────────────────────────────────────────────────────────────────
  const { data: allEntries = [] } = useQuery({
    queryKey: eQk,
    queryFn: async () => {
      if (!boards.length) return []
      const ids = boards.map(b => b.id)
      const { data, error } = await supabase
        .from('scoreboard_entries').select('*').in('scoreboard_id', ids).order('sort_order')
      if (error) throw error
      return data as Entry[]
    },
    enabled: !!spaceId && boards.length > 0,
  })

  // ── Members ────────────────────────────────────────────────────────────────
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

  // ── Realtime ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!spaceId) return
    const ch = supabase.channel(`scoreboards:${spaceId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scoreboards', filter: `space_id=eq.${spaceId}` },
        () => qc.invalidateQueries({ queryKey: bQk }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scoreboard_entries' },
        () => qc.invalidateQueries({ queryKey: eQk }))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [spaceId]) // eslint-disable-line react-hooks/exhaustive-deps

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: bQk })
    qc.invalidateQueries({ queryKey: eQk })
  }

  // ── Create board ───────────────────────────────────────────────────────────
  const createBoard = useMutation({
    mutationFn: async ({ title, kind }: { title: string; kind: Scoreboard['kind'] }) => {
      if (!spaceId) throw new Error('No space')
      const key = title.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') + '_' + Date.now()
      const { data: board, error } = await supabase
        .from('scoreboards').insert({ space_id: spaceId, key, title, kind }).select().single()
      if (error) throw error
      // Tally: seed one entry per member at 0
      if (kind === 'tally') {
        await Promise.all(members.map((m, i) =>
          supabase.from('scoreboard_entries').insert({
            scoreboard_id: board.id, label: `${m.name} ${m.emoji}`,
            value: '0', member_id: m.id, sort_order: i,
          })
        ))
      }
    },
    onSuccess: invalidate,
  })

  // ── Delete board ───────────────────────────────────────────────────────────
  const deleteBoard = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('scoreboards').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })

  // ── Increment: tally or head-to-head win ───────────────────────────────────
  const increment = useMutation({
    mutationFn: async (entry: Entry) => {
      const next = String((parseInt(entry.value, 10) || 0) + 1)
      const { error } = await supabase
        .from('scoreboard_entries')
        .update({ value: next, updated_at: new Date().toISOString() })
        .eq('id', entry.id)
      if (error) throw error
    },
    onMutate: async (entry) => {
      await qc.cancelQueries({ queryKey: eQk })
      const prev = qc.getQueryData<Entry[]>(eQk)
      qc.setQueryData<Entry[]>(eQk, old =>
        (old ?? []).map(e => e.id === entry.id
          ? { ...e, value: String((parseInt(e.value, 10) || 0) + 1) }
          : e)
      )
      return { prev }
    },
    onError: (_e, _v, ctx) => { if (ctx?.prev) qc.setQueryData(eQk, ctx.prev) },
    onSettled: () => qc.invalidateQueries({ queryKey: eQk }),
  })

  // ── Add entry (monthly period or h2h game) ─────────────────────────────────
  const addEntry = useMutation({
    mutationFn: async ({
      boardId, kind, label,
    }: { boardId: string; kind: Scoreboard['kind']; label: string }) => {
      const sort = Math.floor(Date.now() / 1000)
      if (kind === 'monthly') {
        const { error } = await supabase.from('scoreboard_entries').insert({
          scoreboard_id: boardId, label, value: '—', sort_order: sort,
        })
        if (error) throw error
      } else if (kind === 'head-to-head') {
        // One entry per member for the new game
        await Promise.all(members.map((m, i) =>
          supabase.from('scoreboard_entries').insert({
            scoreboard_id: boardId, label, value: '0',
            member_id: m.id, sort_order: sort + i,
          })
        ))
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: eQk }),
  })

  // ── Edit entry value (monthly) ─────────────────────────────────────────────
  const editEntry = useMutation({
    mutationFn: async ({ id, value }: { id: string; value: string }) => {
      const { error } = await supabase
        .from('scoreboard_entries')
        .update({ value, updated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: eQk }),
  })

  // ── Delete entry ───────────────────────────────────────────────────────────
  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('scoreboard_entries').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: eQk }),
  })

  // ── Add missing member to an existing tally ────────────────────────────────
  const addTallyEntry = useMutation({
    mutationFn: async ({ boardId, member }: { boardId: string; member: Member }) => {
      const { error } = await supabase.from('scoreboard_entries').insert({
        scoreboard_id: boardId, label: `${member.name} ${member.emoji}`,
        value: '0', member_id: member.id, sort_order: Math.floor(Date.now() / 1000),
      })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: eQk }),
  })

  const entriesFor = (boardId: string) => allEntries.filter(e => e.scoreboard_id === boardId)

  return {
    boards, members, memberById, me, isLoading,
    entriesFor,
    createBoard, deleteBoard, increment, addEntry, addTallyEntry, editEntry, deleteEntry,
  }
}
