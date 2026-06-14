import { useState } from 'react'
import { useBooksPanel, STATUS_CYCLE } from './useBooks'
import type { Book, Member } from './useBooks'

const STATUS_LABEL: Record<Book['status'], string> = {
  'to-read': 'To Read',
  'reading': 'Reading',
  'done': 'Done',
}

const STATUS_ACTION: Record<Book['status'], string> = {
  'to-read': 'Start',
  'reading': 'Finish',
  'done': 'Unread',
}

const STATUS_ICON: Record<Book['status'], string> = {
  'to-read': '📕',
  'reading': '📖',
  'done': '✅',
}

export default function BooksPanel({ onClose }: { onClose: () => void }) {
  const { byStatus, members, memberById, isLoading, addBook, updateBook, deleteBook } = useBooksPanel()
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')

  const reading = byStatus('reading')
  const toRead = byStatus('to-read')
  const done = byStatus('done')

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !author.trim()) return
    addBook.mutate({ title: title.trim(), author: author.trim() })
    setTitle('')
    setAuthor('')
  }

  function cycleReader(book: Book) {
    // Cycle: unassigned → member[0] → member[1] → both → unassigned
    if (book.both_reading) {
      // both → unassigned
      updateBook.mutate({ id: book.id, patch: { reader: null, both_reading: false } })
    } else if (book.reader === members[members.length - 1]?.id && members.length === 2) {
      // last member → both
      updateBook.mutate({ id: book.id, patch: { both_reading: true } })
    } else {
      // null → member[0], member[0] → member[1]
      const cur = book.reader ?? null
      const idx = members.findIndex(m => m.id === cur)
      const next = members[idx + 1] ?? members[0]
      if (!next) return
      updateBook.mutate({ id: book.id, patch: { reader: next.id, both_reading: false } })
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>📚 Books</h2>
        <button onClick={onClose} aria-label="Close" className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-70" style={{ color: 'var(--ink-muted)' }}>✕</button>
      </div>

      {isLoading ? (
        <p className="text-sm text-center py-6" style={{ color: 'var(--ink-muted)' }}>Loading…</p>
      ) : (
        <div className="space-y-5">
          {/* Reading now */}
          {reading.length > 0 && (
            <Section title="Reading now">
              {reading.map(book => (
                <BookRow key={book.id} book={book} members={members} memberById={memberById}
                  onCycleStatus={() => updateBook.mutate({ id: book.id, patch: { status: STATUS_CYCLE[book.status] } })}
                  onCycleReader={() => cycleReader(book)}
                  onDelete={() => deleteBook.mutate(book.id)}
                />
              ))}
            </Section>
          )}

          {/* To read */}
          {toRead.length > 0 && (
            <Section title="To read">
              {toRead.map(book => (
                <BookRow key={book.id} book={book} members={members} memberById={memberById}
                  onCycleStatus={() => updateBook.mutate({ id: book.id, patch: { status: STATUS_CYCLE[book.status] } })}
                  onCycleReader={() => cycleReader(book)}
                  onDelete={() => deleteBook.mutate(book.id)}
                />
              ))}
            </Section>
          )}

          {/* Done */}
          {done.length > 0 && (
            <Section title="Finished">
              {done.map(book => (
                <BookRow key={book.id} book={book} members={members} memberById={memberById}
                  onCycleStatus={() => updateBook.mutate({ id: book.id, patch: { status: STATUS_CYCLE[book.status] } })}
                  onCycleReader={() => cycleReader(book)}
                  onDelete={() => deleteBook.mutate(book.id)}
                />
              ))}
            </Section>
          )}

          {reading.length === 0 && toRead.length === 0 && done.length === 0 && (
            <div className="py-8 text-center space-y-2">
              <p className="text-2xl">📚</p>
              <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>No books yet — add one below.</p>
            </div>
          )}
        </div>
      )}

      {/* Add book */}
      <form onSubmit={handleAdd} className="space-y-2 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Title"
          className="w-full text-sm px-3 py-2 rounded-lg outline-none"
          style={{ background: 'var(--bg)', color: 'var(--ink)', border: '1px solid var(--border)' }}
        />
        <div className="flex gap-2">
          <input
            type="text"
            value={author}
            onChange={e => setAuthor(e.target.value)}
            placeholder="Author"
            className="flex-1 text-sm px-3 py-2 rounded-lg outline-none"
            style={{ background: 'var(--bg)', color: 'var(--ink)', border: '1px solid var(--border)' }}
          />
          <button
            type="submit"
            disabled={!title.trim() || !author.trim() || addBook.isPending}
            className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-40"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            Add
          </button>
        </div>
      </form>
    </div>
  )
}

// ── Section ───────────────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--ink-muted)' }}>{title}</p>
      <ul className="space-y-0.5">{children}</ul>
    </div>
  )
}

// ── Book row ──────────────────────────────────────────────────────────────────

function BookRow({ book, members, memberById, onCycleStatus, onCycleReader, onDelete }: {
  book: Book
  members: Member[]
  memberById: Record<string, Member>
  onCycleStatus: () => void
  onCycleReader: () => void
  onDelete: () => void
}) {
  const isBoth = book.both_reading
  const reader = !isBoth && book.reader ? memberById[book.reader] : null
  const [m1, m2] = members

  return (
    <li className="flex items-center gap-2 py-1.5 px-1 rounded-lg group">
      <span className="text-base flex-shrink-0" aria-label={STATUS_LABEL[book.status]}>
        {STATUS_ICON[book.status]}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate" style={{ color: 'var(--ink)' }}>{book.title}</p>
        <p className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>{book.author}</p>
      </div>

      {/* Reader badge — tap to cycle */}
      <button
        onClick={onCycleReader}
        title={isBoth ? 'Both reading' : reader ? `Reader: ${reader.name}` : 'Assign reader'}
        className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 overflow-hidden"
        style={isBoth && m1 && m2
          ? { background: `linear-gradient(135deg, ${m1.color} 50%, ${m2.color} 50%)` }
          : { background: reader ? reader.color : 'var(--border)', color: reader ? '#fff' : 'var(--ink-muted)' }
        }
      >
        {isBoth ? <span style={{ color: '#fff', fontSize: 10 }}>♡</span> : reader ? reader.name[0].toUpperCase() : '·'}
      </button>

      {/* Status action */}
      <button
        onClick={onCycleStatus}
        className="text-xs px-2 py-1 rounded-lg flex-shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--ink-muted)' }}
      >
        {STATUS_ACTION[book.status]}
      </button>

      {/* Delete */}
      <button
        onClick={onDelete}
        className="w-6 h-6 flex items-center justify-center text-base opacity-0 group-hover:opacity-50 focus-visible:opacity-50"
        style={{ color: 'var(--ink-muted)' }}
        aria-label="Delete"
      >×</button>
    </li>
  )
}
