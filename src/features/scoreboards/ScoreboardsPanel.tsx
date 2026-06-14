import { useState } from 'react'
import { useScoreboardsPanel } from './useScoreboards'
import type { Scoreboard, Entry, Member } from './useScoreboards'

type View = 'list' | 'create' | { board: Scoreboard }

export default function ScoreboardsPanel({ onClose }: { onClose: () => void }) {
  const ctx = useScoreboardsPanel()
  const [view, setView] = useState<View>('list')

  if (view === 'list') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>🎲 Scoreboards</h2>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setView('create')}
              className="text-sm px-3 py-1.5 rounded-lg font-medium"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              New
            </button>
            <button onClick={onClose} aria-label="Close" className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-70" style={{ color: 'var(--ink-muted)' }}>✕</button>
          </div>
        </div>

        {ctx.isLoading ? (
          <p className="text-sm text-center py-6" style={{ color: 'var(--ink-muted)' }}>Loading…</p>
        ) : ctx.boards.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-2xl">🎲</p>
            <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>No scoreboards yet. Create one.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {ctx.boards.map(board => (
              <BoardCard
                key={board.id}
                board={board}
                entries={ctx.entriesFor(board.id)}
                memberById={ctx.memberById}
                onOpen={() => setView({ board })}
              />
            ))}
          </ul>
        )}
      </div>
    )
  }

  if (view === 'create') {
    return (
      <CreateView
        onCancel={() => setView('list')}
        onCreate={async (title, kind) => {
          await ctx.createBoard.mutateAsync({ title, kind })
          setView('list')
        }}
        isPending={ctx.createBoard.isPending}
        error={ctx.createBoard.error?.message ?? null}
      />
    )
  }

  const { board } = view
  const props = {
    board,
    entries: ctx.entriesFor(board.id),
    members: ctx.members,
    memberById: ctx.memberById,
    onBack: () => setView('list'),
    onDelete: async () => { await ctx.deleteBoard.mutateAsync(board.id); setView('list') },
    increment: ctx.increment,
    addEntry: ctx.addEntry,
    addTallyEntry: ctx.addTallyEntry,
    editEntry: ctx.editEntry,
    deleteEntry: ctx.deleteEntry,
  }

  if (board.kind === 'tally') return <TallyDetail {...props} />
  return <MonthlyDetail {...props} />
}

// ── Shared detail props ───────────────────────────────────────────────────────

type DetailProps = {
  board: Scoreboard
  entries: Entry[]
  members: Member[]
  memberById: Record<string, Member>
  onBack: () => void
  onDelete: () => void
  increment: { mutate: (e: Entry) => void }
  addEntry: { mutate: (args: { boardId: string; kind: Scoreboard['kind']; label: string }) => void; isPending: boolean }
  addTallyEntry: { mutate: (args: { boardId: string; member: Member }) => void; isPending: boolean }
  editEntry: { mutate: (args: { id: string; value: string }) => void }
  deleteEntry: { mutate: (id: string) => void }
}

function DetailHeader({ board, onBack, onDelete }: { board: Scoreboard; onBack: () => void; onDelete: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <button onClick={onBack} className="text-sm flex items-center gap-1" style={{ color: 'var(--ink-muted)' }}>← Back</button>
      <h3 className="text-base font-semibold" style={{ color: 'var(--ink)' }}>{board.title}</h3>
      <button onClick={() => { if (window.confirm('Delete this scoreboard?')) onDelete() }} className="text-sm" style={{ color: 'var(--ink-muted)' }}>Delete</button>
    </div>
  )
}

// ── Tally ─────────────────────────────────────────────────────────────────────

function TallyDetail({ board, entries, members, memberById, onBack, onDelete, increment, addTallyEntry }: DetailProps) {
  const membersWithEntries = new Set(entries.map(e => e.member_id).filter(Boolean))
  const missingMembers = members.filter(m => !membersWithEntries.has(m.id))

  return (
    <div className="space-y-4">
      <DetailHeader board={board} onBack={onBack} onDelete={onDelete} />
      <div style={{ borderTop: '1px solid var(--border)' }} />
      <ul className="space-y-3">
        {entries.map(entry => {
          const member = entry.member_id ? memberById[entry.member_id] : undefined
          return (
            <li key={entry.id} className="flex items-center gap-3">
              {member && (
                <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: member.color }} />
              )}
              <span className="flex-1 text-sm font-medium" style={{ color: 'var(--ink)' }}>
                {entry.label}
              </span>
              <span className="text-2xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                {entry.value}
              </span>
              <button
                onClick={() => increment.mutate(entry)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
                style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--ink)' }}
                aria-label={`Add point for ${entry.label}`}
              >
                +1
              </button>
            </li>
          )
        })}
      </ul>
      {missingMembers.length > 0 && (
        <div className="pt-2 space-y-2" style={{ borderTop: '1px solid var(--border)' }}>
          {missingMembers.map(m => (
            <button
              key={m.id}
              onClick={() => addTallyEntry.mutate({ boardId: board.id, member: m })}
              disabled={addTallyEntry.isPending}
              className="flex items-center gap-2 text-sm disabled:opacity-40"
              style={{ color: 'var(--ink-muted)' }}
            >
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: m.color }} />
              + Add {m.name} {m.emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Monthly ───────────────────────────────────────────────────────────────────

function MonthlyDetail({ board, entries, onBack, onDelete, addEntry, editEntry, deleteEntry }: DetailProps) {
  const [newLabel, setNewLabel] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editVal, setEditVal] = useState('')

  function startEdit(entry: Entry) {
    setEditingId(entry.id)
    setEditVal(entry.value === '—' ? '' : entry.value)
  }

  function commitEdit(id: string) {
    editEntry.mutate({ id, value: editVal.trim() || '—' })
    setEditingId(null)
  }

  return (
    <div className="space-y-4">
      <DetailHeader board={board} onBack={onBack} onDelete={onDelete} />
      <div style={{ borderTop: '1px solid var(--border)' }} />

      <ul className="space-y-2">
        {entries.map(entry => (
          <li key={entry.id} className="flex items-center gap-3">
            <span className="flex-1 text-sm" style={{ color: 'var(--ink)' }}>{entry.label}</span>
            {editingId === entry.id ? (
              <form onSubmit={e => { e.preventDefault(); commitEdit(entry.id) }} className="flex items-center gap-2">
                <input
                  autoFocus
                  value={editVal}
                  onChange={e => setEditVal(e.target.value)}
                  placeholder="e.g. 5.18"
                  className="w-24 text-sm px-2 py-1 rounded-lg outline-none text-right"
                  style={{ background: 'var(--bg)', color: 'var(--ink)', border: '1px solid var(--border)' }}
                />
                <button type="submit" className="text-xs font-medium" style={{ color: 'var(--accent)' }}>Save</button>
                <button type="button" onClick={() => setEditingId(null)} className="text-xs" style={{ color: 'var(--ink-muted)' }}>✕</button>
              </form>
            ) : (
              <>
                <button onClick={() => startEdit(entry)} className="text-sm font-medium tabular-nums text-right min-w-[3rem]" style={{ color: 'var(--accent)' }}>
                  {entry.value}
                </button>
                <button
                  onClick={() => deleteEntry.mutate(entry.id)}
                  className="opacity-40 text-sm w-5"
                  style={{ color: 'var(--ink-muted)' }}
                  aria-label="Delete"
                >×</button>
              </>
            )}
          </li>
        ))}
      </ul>

      <form
        onSubmit={e => {
          e.preventDefault()
          const label = newLabel.trim()
          if (!label) return
          addEntry.mutate({ boardId: board.id, kind: 'monthly', label })
          setNewLabel('')
        }}
        className="flex items-center gap-2 pt-3"
        style={{ borderTop: '1px solid var(--border)' }}
      >
        <input
          value={newLabel}
          onChange={e => setNewLabel(e.target.value)}
          placeholder="Add period (e.g. July)"
          className="flex-1 text-sm px-3 py-2 rounded-lg outline-none"
          style={{ background: 'var(--bg)', color: 'var(--ink)', border: '1px solid var(--border)' }}
        />
        <button
          type="submit"
          disabled={!newLabel.trim() || addEntry.isPending}
          className="text-sm px-3 py-2 rounded-lg font-medium disabled:opacity-40"
          style={{ background: 'var(--accent)', color: '#fff' }}
        >Add</button>
      </form>
    </div>
  )
}

// ── Create view ───────────────────────────────────────────────────────────────

function CreateView({ onCancel, onCreate, isPending, error }: {
  onCancel: () => void
  onCreate: (title: string, kind: Scoreboard['kind']) => Promise<void>
  isPending: boolean
  error: string | null
}) {
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<Scoreboard['kind']>('tally')

  const kinds: { value: Scoreboard['kind']; label: string; desc: string }[] = [
    { value: 'tally', label: 'Tally', desc: 'Track wins or points per person' },
    { value: 'monthly', label: 'Monthly', desc: 'Track a stat by time period' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={onCancel} className="text-sm" style={{ color: 'var(--ink-muted)' }}>← Cancel</button>
        <h2 className="text-base font-semibold" style={{ color: 'var(--ink)' }}>New scoreboard</h2>
        <div className="w-16" />
      </div>
      <div style={{ borderTop: '1px solid var(--border)' }} />

      <div className="space-y-1">
        <label className="text-xs" style={{ color: 'var(--ink-muted)' }}>Title</label>
        <input
          autoFocus
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="e.g. Wordle Scores"
          className="w-full text-sm px-3 py-2 rounded-lg outline-none"
          style={{ background: 'var(--bg)', color: 'var(--ink)', border: '1px solid var(--border)' }}
        />
      </div>

      <div className="space-y-2">
        <label className="text-xs" style={{ color: 'var(--ink-muted)' }}>Kind</label>
        {kinds.map(k => (
          <button
            key={k.value}
            type="button"
            onClick={() => setKind(k.value)}
            className="w-full flex items-start gap-3 p-3 rounded-xl text-left"
            style={{
              background: kind === k.value ? 'var(--accent)' : 'var(--bg)',
              border: `1px solid ${kind === k.value ? 'var(--accent)' : 'var(--border)'}`,
            }}
          >
            <div>
              <p className="text-sm font-medium" style={{ color: kind === k.value ? '#fff' : 'var(--ink)' }}>{k.label}</p>
              <p className="text-xs mt-0.5" style={{ color: kind === k.value ? 'rgba(255,255,255,0.75)' : 'var(--ink-muted)' }}>{k.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button
        onClick={() => { if (title.trim()) onCreate(title.trim(), kind) }}
        disabled={!title.trim() || isPending}
        className="w-full py-3 rounded-xl font-medium disabled:opacity-40"
        style={{ background: 'var(--accent)', color: '#fff' }}
      >
        {isPending ? 'Creating…' : 'Create scoreboard'}
      </button>
    </div>
  )
}

// ── Board card (list) ─────────────────────────────────────────────────────────

function BoardCard({ board, entries, memberById, onOpen }: {
  board: Scoreboard
  entries: Entry[]
  memberById: Record<string, Member>
  onOpen: () => void
}) {
  const kindLabel = board.kind === 'head-to-head' ? 'H2H' : board.kind.charAt(0).toUpperCase() + board.kind.slice(1)

  return (
    <li>
      <button
        onClick={onOpen}
        className="w-full text-left p-4 rounded-xl transition-opacity hover:opacity-80"
        style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>{board.title}</span>
          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--surface)', color: 'var(--ink-muted)' }}>{kindLabel}</span>
        </div>
        <ScoreSummary board={board} entries={entries} memberById={memberById} />
      </button>
    </li>
  )
}

function ScoreSummary({ board, entries, memberById }: {
  board: Scoreboard
  entries: Entry[]
  memberById: Record<string, Member>
}) {
  if (entries.length === 0) {
    return <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>No entries yet</p>
  }

  if (board.kind === 'tally') {
    return (
      <div className="flex gap-4">
        {entries.map(e => {
          const m = e.member_id ? memberById[e.member_id] : undefined
          return (
            <div key={e.id} className="flex items-center gap-1.5">
              {m && <span className="w-2 h-2 rounded-full" style={{ background: m.color }} />}
              <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>{e.label}</span>
              <span className="text-sm font-bold" style={{ color: 'var(--accent)' }}>{e.value}</span>
            </div>
          )
        })}
      </div>
    )
  }

  const recent = entries.slice(-2)
  return (
    <div className="flex gap-3">
      {recent.map(e => (
        <div key={e.id} className="flex items-center gap-1.5">
          <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>{e.label}</span>
          <span className="text-sm font-bold" style={{ color: 'var(--accent)' }}>{e.value}</span>
        </div>
      ))}
    </div>
  )
}
