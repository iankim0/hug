import { useRef, useState } from 'react'
import { useLetterboxPanel, getImagePaths, imagePublicUrl } from './useLetterbox'
import type { Letter, Member, NewLetter } from './useLetterbox'

type View = 'list' | 'compose' | { letter: Letter }

export default function LetterboxPanel({ onClose }: { onClose: () => void }) {
  const { letters, memberById, me, isLoading, send, del } = useLetterboxPanel()
  const [view, setView] = useState<View>('list')

  // ── List ──────────────────────────────────────────────────────────────────
  if (view === 'list') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>💌 Letterbox</h2>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setView('compose')}
              className="text-sm px-3 py-1.5 rounded-lg font-medium"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              Write
            </button>
            <button onClick={onClose} aria-label="Close" className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-70" style={{ color: 'var(--ink-muted)' }}>✕</button>
          </div>
        </div>

        {isLoading ? (
          <p className="text-sm text-center py-6" style={{ color: 'var(--ink-muted)' }}>Loading…</p>
        ) : letters.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-2xl">💌</p>
            <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>No letters yet. Write the first one.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {letters.map(letter => (
              <LetterCard
                key={letter.id}
                letter={letter}
                author={letter.author ? memberById[letter.author] : undefined}
                isOwn={letter.author === me?.id}
                onOpen={() => setView({ letter })}
                onDelete={() => del.mutate(letter)}
              />
            ))}
          </ul>
        )}
      </div>
    )
  }

  // ── Compose ───────────────────────────────────────────────────────────────
  if (view === 'compose') {
    return (
      <ComposeView
        onCancel={() => setView('list')}
        onSend={async (fields, imageFile) => {
          await send.mutateAsync({ fields, imageFile })
          setView('list')
        }}
        isSending={send.isPending}
        error={send.error?.message ?? null}
      />
    )
  }

  // ── Read ──────────────────────────────────────────────────────────────────
  const { letter } = view
  return (
    <ReadView
      letter={letter}
      author={letter.author ? memberById[letter.author] : undefined}
      isOwn={letter.author === me?.id}
      onBack={() => setView('list')}
      onDelete={async () => {
        await del.mutateAsync(letter)
        setView('list')
      }}
    />
  )
}

// ── Letter card (list item) ───────────────────────────────────────────────────

function LetterCard({
  letter, author, isOwn, onOpen, onDelete,
}: {
  letter: Letter
  author: Member | undefined
  isOwn: boolean
  onOpen: () => void
  onDelete: () => void
}) {
  const imagePaths = getImagePaths(letter.image_urls)
  const preview = letter.body ? letter.body.slice(0, 100) + (letter.body.length > 100 ? '…' : '') : null

  return (
    <li>
      <button
        onClick={onOpen}
        className="w-full text-left p-4 rounded-xl transition-opacity hover:opacity-80"
        style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ background: author?.color ?? 'var(--accent)' }}
            />
            <span className="text-xs font-medium truncate" style={{ color: 'var(--ink-muted)' }}>
              {author?.name ?? '…'}
            </span>
          </div>
          <span className="text-xs flex-shrink-0" style={{ color: 'var(--ink-muted)' }}>
            {formatDate(letter.created_at)}
          </span>
        </div>

        {letter.title && (
          <p className="mt-2 text-sm font-medium leading-snug" style={{ color: 'var(--ink)' }}>
            {letter.title}
          </p>
        )}
        {preview && (
          <p className="mt-1 text-sm leading-relaxed" style={{ color: letter.title ? 'var(--ink-muted)' : 'var(--ink)' }}>
            {preview}
          </p>
        )}
        <div className="mt-2 flex items-center gap-3">
          {imagePaths.length > 0 && (
            <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>🖼 {imagePaths.length} photo{imagePaths.length > 1 ? 's' : ''}</span>
          )}
          {letter.link && (
            <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>🔗 link</span>
          )}
        </div>
      </button>
      {isOwn && (
        <button
          onClick={e => { e.stopPropagation(); onDelete() }}
          className="mt-1 text-xs px-2 py-0.5 rounded opacity-40 hover:opacity-80"
          style={{ color: 'var(--ink-muted)' }}
        >
          Delete
        </button>
      )}
    </li>
  )
}

// ── Read view ─────────────────────────────────────────────────────────────────

function ReadView({
  letter, author, isOwn, onBack, onDelete,
}: {
  letter: Letter
  author: Member | undefined
  isOwn: boolean
  onBack: () => void
  onDelete: () => void
}) {
  const imagePaths = getImagePaths(letter.image_urls)

  return (
    <div className="space-y-4">
      {/* Nav */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-sm flex items-center gap-1" style={{ color: 'var(--ink-muted)' }}>
          ← Back
        </button>
        {isOwn && (
          <button
            onClick={onDelete}
            className="text-sm"
            style={{ color: 'var(--ink-muted)' }}
          >
            Delete
          </button>
        )}
      </div>

      {/* Author + date */}
      <div className="flex items-center gap-2">
        <span className="w-3 h-3 rounded-full" style={{ background: author?.color ?? 'var(--accent)' }} />
        <span className="text-sm font-medium" style={{ color: 'var(--ink)' }}>{author?.name ?? '…'}</span>
        <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>{formatDate(letter.created_at)}</span>
      </div>

      <div style={{ borderTop: '1px solid var(--border)' }} />

      {/* Title */}
      {letter.title && (
        <h3 className="text-base font-semibold leading-snug" style={{ color: 'var(--ink)' }}>
          {letter.title}
        </h3>
      )}

      {/* Body */}
      {letter.body && (
        <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--ink)' }}>
          {letter.body}
        </p>
      )}

      {/* Images */}
      {imagePaths.length > 0 && (
        <div className="space-y-2">
          {imagePaths.map(path => (
            <img
              key={path}
              src={imagePublicUrl(path)}
              alt=""
              className="w-full rounded-xl object-cover max-h-72"
            />
          ))}
        </div>
      )}

      {/* Link */}
      {letter.link && (
        <a
          href={letter.link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm truncate"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--accent)' }}
        >
          🔗 <span className="truncate">{letter.link}</span>
        </a>
      )}
    </div>
  )
}

// ── Compose view ──────────────────────────────────────────────────────────────

function ComposeView({
  onCancel, onSend, isSending, error,
}: {
  onCancel: () => void
  onSend: (fields: NewLetter, imageFile: File | null) => Promise<void>
  isSending: boolean
  error: string | null
}) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [link, setLink] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const hasContent = title.trim() || body.trim() || link.trim() || imageFile

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  function removeImage() {
    setImageFile(null)
    setImagePreview(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!hasContent || isSending) return
    await onSend({ title, body, link, image_urls: null }, imageFile)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Nav */}
      <div className="flex items-center justify-between">
        <button type="button" onClick={onCancel} className="text-sm" style={{ color: 'var(--ink-muted)' }}>
          ← Cancel
        </button>
        <h2 className="text-base font-semibold" style={{ color: 'var(--ink)' }}>Write a letter</h2>
        <button
          type="submit"
          disabled={!hasContent || isSending}
          className="text-sm font-medium disabled:opacity-40"
          style={{ color: 'var(--accent)' }}
        >
          {isSending ? 'Sending…' : 'Send'}
        </button>
      </div>

      <div style={{ borderTop: '1px solid var(--border)' }} />

      {/* Title */}
      <input
        type="text"
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="Subject (optional)"
        className="w-full text-sm px-0 py-1 outline-none bg-transparent font-medium"
        style={{ color: 'var(--ink)', borderBottom: '1px solid var(--border)' }}
      />

      {/* Body */}
      <textarea
        value={body}
        onChange={e => setBody(e.target.value)}
        placeholder="Write something…"
        rows={5}
        className="w-full text-sm px-0 py-1 outline-none bg-transparent resize-none leading-relaxed"
        style={{ color: 'var(--ink)' }}
      />

      {/* Image preview */}
      {imagePreview && (
        <div className="relative">
          <img src={imagePreview} alt="preview" className="w-full rounded-xl object-cover max-h-48" />
          <button
            type="button"
            onClick={removeImage}
            className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-sm"
            style={{ background: 'rgba(0,0,0,0.5)', color: '#fff' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Link */}
      <input
        type="url"
        value={link}
        onChange={e => setLink(e.target.value)}
        placeholder="Link (optional)"
        className="w-full text-sm px-0 py-1 outline-none bg-transparent"
        style={{ color: 'var(--ink)', borderBottom: '1px solid var(--border)' }}
      />

      {/* Attach image */}
      {!imageFile && (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2 text-sm"
          style={{ color: 'var(--ink-muted)' }}
        >
          🖼 Attach a photo
        </button>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={handleImageChange}
        className="hidden"
      />

      {error && <p className="text-red-500 text-sm">{error}</p>}
    </form>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
