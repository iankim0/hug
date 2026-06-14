import { useState } from 'react'
import { useChecklistPanel } from './useChecklist'
import type { ChecklistItem } from './useChecklist'

export default function ChecklistPanel({ onClose }: { onClose: () => void }) {
  const { topLevel, childrenOf, isLoading, toggle, add, del } = useChecklistPanel()
  const [newLabel, setNewLabel] = useState('')
  const [addingChildOf, setAddingChildOf] = useState<string | null>(null)
  const [childLabel, setChildLabel] = useState('')

  function submitTop(e: React.FormEvent) {
    e.preventDefault()
    const label = newLabel.trim()
    if (!label) return
    add.mutate({ label })
    setNewLabel('')
  }

  function submitChild(e: React.FormEvent, parentId: string) {
    e.preventDefault()
    const label = childLabel.trim()
    if (!label) return
    add.mutate({ label, parentId })
    setChildLabel('')
    setAddingChildOf(null)
  }

  function openChildForm(itemId: string) {
    setAddingChildOf(itemId)
    setChildLabel('')
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>📌 Checklist</h2>
        <button
          onClick={onClose}
          aria-label="Close"
          className="w-8 h-8 flex items-center justify-center rounded-lg text-lg hover:opacity-70"
          style={{ color: 'var(--ink-muted)' }}
        >
          ✕
        </button>
      </div>

      {/* List */}
      {isLoading ? (
        <p className="text-sm text-center py-6" style={{ color: 'var(--ink-muted)' }}>Loading…</p>
      ) : (
        <ul className="space-y-0.5">
          {topLevel.length === 0 && (
            <li className="py-6 text-center text-sm" style={{ color: 'var(--ink-muted)' }}>
              Nothing here yet — add the first item below.
            </li>
          )}

          {topLevel.map(item => {
            const children = childrenOf(item.id)
            const doneCount = children.filter(c => c.is_done).length

            return (
              <li key={item.id}>
                <ItemRow
                  item={item}
                  onToggle={() => toggle.mutate({ id: item.id, isDone: !item.is_done })}
                  onDelete={() => del.mutate(item.id)}
                  onAddChild={() => openChildForm(item.id)}
                  badge={children.length > 0 ? `${doneCount}/${children.length}` : undefined}
                />

                {/* Children */}
                {children.length > 0 && (
                  <ul className="ml-7 space-y-0.5 mt-0.5">
                    {children.map(child => (
                      <ItemRow
                        key={child.id}
                        item={child}
                        onToggle={() => toggle.mutate({ id: child.id, isDone: !child.is_done })}
                        onDelete={() => del.mutate(child.id)}
                        small
                      />
                    ))}
                  </ul>
                )}

                {/* Inline add-child form */}
                {addingChildOf === item.id && (
                  <form
                    onSubmit={e => submitChild(e, item.id)}
                    className="ml-7 mt-1.5 flex items-center gap-2"
                  >
                    <input
                      autoFocus
                      type="text"
                      value={childLabel}
                      onChange={e => setChildLabel(e.target.value)}
                      placeholder="Add sub-item…"
                      className="flex-1 text-sm px-3 py-1.5 rounded-lg outline-none"
                      style={{ background: 'var(--bg)', color: 'var(--ink)', border: '1px solid var(--border)' }}
                    />
                    <button
                      type="submit"
                      className="text-sm px-3 py-1.5 rounded-lg font-medium"
                      style={{ background: 'var(--accent)', color: '#fff' }}
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingChildOf(null)}
                      className="text-sm"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      Cancel
                    </button>
                  </form>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {/* Add top-level item */}
      <form
        onSubmit={submitTop}
        className="flex items-center gap-2 pt-3"
        style={{ borderTop: '1px solid var(--border)' }}
      >
        <input
          type="text"
          value={newLabel}
          onChange={e => setNewLabel(e.target.value)}
          placeholder="Add item…"
          className="flex-1 text-sm px-3 py-2 rounded-lg outline-none"
          style={{ background: 'var(--bg)', color: 'var(--ink)', border: '1px solid var(--border)' }}
        />
        <button
          type="submit"
          disabled={!newLabel.trim() || add.isPending}
          className="text-sm px-4 py-2 rounded-lg font-medium disabled:opacity-40"
          style={{ background: 'var(--accent)', color: '#fff' }}
        >
          Add
        </button>
      </form>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ItemRow({
  item,
  onToggle,
  onDelete,
  onAddChild,
  badge,
  small = false,
}: {
  item: ChecklistItem
  onToggle: () => void
  onDelete: () => void
  onAddChild?: () => void
  badge?: string
  small?: boolean
}) {
  return (
    <div className="flex items-center gap-2 py-1 rounded-lg group px-1">
      <Checkbox checked={item.is_done} onChange={onToggle} />
      <span
        className={`flex-1 ${small ? 'text-sm' : 'text-sm'}`}
        style={{
          color: item.is_done ? 'var(--ink-muted)' : 'var(--ink)',
          textDecoration: item.is_done ? 'line-through' : 'none',
        }}
      >
        {item.label}
      </span>
      {badge && (
        <span className="text-xs tabular-nums" style={{ color: 'var(--ink-muted)' }}>
          {badge}
        </span>
      )}
      {onAddChild && (
        <button
          onClick={onAddChild}
          aria-label="Add sub-item"
          title="Add sub-item"
          className="opacity-0 group-hover:opacity-60 focus-visible:opacity-60 w-6 h-6 flex items-center justify-center rounded text-base leading-none"
          style={{ color: 'var(--ink-muted)' }}
        >
          +
        </button>
      )}
      <button
        onClick={onDelete}
        aria-label="Delete"
        className="opacity-0 group-hover:opacity-60 focus-visible:opacity-60 w-6 h-6 flex items-center justify-center rounded text-base leading-none"
        style={{ color: 'var(--ink-muted)' }}
      >
        ×
      </button>
    </div>
  )
}

function Checkbox({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onChange}
      className="flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors"
      style={{
        borderColor: checked ? 'var(--accent)' : 'var(--border)',
        background: checked ? 'var(--accent)' : 'transparent',
      }}
    >
      {checked && (
        <svg width="10" height="8" viewBox="0 0 10 8" fill="none" aria-hidden="true">
          <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )}
    </button>
  )
}
