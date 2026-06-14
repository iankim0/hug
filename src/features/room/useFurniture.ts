import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useMyMembership } from '../../lib/useMyMembership'
import { defaultPreset } from '../../room/presets/default'
import { catalogByKey } from '../../room/catalog'
import type { Tables } from '../../lib/database.types'

type FurnitureRow = Tables<'furniture'>

export function useFurniture() {
  const { data: me } = useMyMembership()
  const spaceId = me?.space_id ?? null
  const qc = useQueryClient()
  const qk = ['furniture', spaceId] as const

  const { data: rows = [], isLoading } = useQuery({
    queryKey: qk,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('furniture').select('*').eq('space_id', spaceId!)
      if (error) throw error
      return data as FurnitureRow[]
    },
    enabled: !!spaceId,
    staleTime: Infinity,
  })

  // Merge DB rows with preset defaults. Validate category so a stale DB row
  // for the wrong category (e.g. letterbox saved in a frame slot) falls back
  // to the slot's default rather than rendering the wrong piece.
  const placedBySlot: Record<string, { catalog_key: string; variant: string }> = Object.fromEntries(
    defaultPreset.slots.map(slot => {
      const row = rows.find(r => r.slot_key === slot.slotKey)
      const rowEntry = row ? catalogByKey[row.catalog_key] : null
      const valid = rowEntry?.category === slot.category ? row : null
      return [slot.slotKey, {
        catalog_key: valid?.catalog_key ?? slot.defaultCatalogKey,
        variant:     valid?.variant     ?? slot.defaultVariant,
      }]
    })
  )

  const upsertSlot = useMutation({
    mutationFn: async ({ slotKey, catalogKey, variant }: { slotKey: string; catalogKey: string; variant: string }) => {
      if (!spaceId) throw new Error('No space')
      const { error } = await supabase.from('furniture').upsert(
        { space_id: spaceId, slot_key: slotKey, catalog_key: catalogKey, variant, enabled: true, updated_at: new Date().toISOString() },
        { onConflict: 'space_id,slot_key' }
      )
      if (error) throw error
    },
    onMutate: async ({ slotKey, catalogKey, variant }) => {
      await qc.cancelQueries({ queryKey: qk })
      const prev = qc.getQueryData<FurnitureRow[]>(qk)
      qc.setQueryData<FurnitureRow[]>(qk, old => {
        const list = old ?? []
        const exists = list.find(r => r.slot_key === slotKey)
        if (exists) return list.map(r => r.slot_key === slotKey ? { ...r, catalog_key: catalogKey, variant } : r)
        return [...list, { id: 'tmp', space_id: spaceId!, slot_key: slotKey, catalog_key: catalogKey, variant, enabled: true, created_at: '', updated_at: '' }]
      })
      return { prev }
    },
    onError: (_e, _v, ctx) => { if (ctx?.prev) qc.setQueryData(qk, ctx.prev) },
    onSettled: () => qc.invalidateQueries({ queryKey: qk }),
  })

  // isReady: false while the first fetch is in flight so the room fades in
  // cleanly instead of flickering from defaults → DB rows.
  const isReady = !isLoading

  return { placedBySlot, upsertSlot, isReady }
}
