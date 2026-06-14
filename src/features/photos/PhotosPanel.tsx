import { useRef, useState } from 'react'
import { usePhotosPanel, photoPublicUrl } from './usePhotos'
import type { Photo } from './usePhotos'

type View = 'grid' | { photo: Photo }

export default function PhotosPanel({ onClose }: { onClose: () => void }) {
  const { photos, isLoading, me, upload, deletePhoto } = usePhotosPanel()
  const [view, setView] = useState<View>('grid')
  const [caption, setCaption] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!file) return
    upload.mutate({ file, caption }, {
      onSuccess: () => {
        setFile(null)
        setPreview(null)
        setCaption('')
        if (inputRef.current) inputRef.current.value = ''
      },
    })
  }

  function clearCompose() {
    setFile(null)
    setPreview(null)
    setCaption('')
    if (inputRef.current) inputRef.current.value = ''
  }

  // ── Lightbox ──────────────────────────────────────────────────────────────

  if (view !== 'grid') {
    const { photo } = view
    const isOwn = photo.created_by === me?.id
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button onClick={() => setView('grid')} className="text-sm" style={{ color: 'var(--ink-muted)' }}>← Back</button>
          {isOwn && (
            <button
              onClick={() => {
                if (window.confirm('Delete this photo?')) {
                  deletePhoto.mutate(photo, { onSuccess: () => setView('grid') })
                }
              }}
              className="text-sm"
              style={{ color: 'var(--ink-muted)' }}
            >
              Delete
            </button>
          )}
        </div>
        <img
          src={photoPublicUrl(photo.storage_path)}
          alt={photo.caption ?? ''}
          className="w-full rounded-xl object-cover"
          style={{ maxHeight: '55dvh' }}
        />
        {photo.caption && (
          <p className="text-sm text-center" style={{ color: 'var(--ink)' }}>{photo.caption}</p>
        )}
        <p className="text-xs text-center" style={{ color: 'var(--ink-muted)' }}>
          {new Date(photo.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </div>
    )
  }

  // ── Grid ──────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>🖼️ Photos</h2>
        <button onClick={onClose} aria-label="Close" className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-70" style={{ color: 'var(--ink-muted)' }}>✕</button>
      </div>

      {isLoading ? (
        <p className="text-sm text-center py-6" style={{ color: 'var(--ink-muted)' }}>Loading…</p>
      ) : photos.length === 0 && !preview ? (
        <div className="py-8 text-center space-y-2">
          <p className="text-2xl">📷</p>
          <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>No photos yet — add one below.</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1.5">
          {photos.map(photo => (
            <button
              key={photo.id}
              onClick={() => setView({ photo })}
              className="aspect-square rounded-lg overflow-hidden hover:opacity-90 transition-opacity focus-visible:ring-2"
            >
              <img
                src={photoPublicUrl(photo.storage_path)}
                alt={photo.caption ?? ''}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Upload form */}
      <form onSubmit={handleUpload} className="space-y-2 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
        {preview ? (
          <div className="relative rounded-xl overflow-hidden">
            <img src={preview} alt="Preview" className="w-full object-cover rounded-xl" style={{ maxHeight: 200 }} />
            <button
              type="button"
              onClick={clearCompose}
              className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: 'rgba(0,0,0,0.5)', color: '#fff' }}
            >×</button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full py-4 rounded-xl text-sm border-dashed"
            style={{ border: '2px dashed var(--border)', color: 'var(--ink-muted)' }}
          >
            + Choose photo
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
        {preview && (
          <div className="flex gap-2">
            <input
              type="text"
              value={caption}
              onChange={e => setCaption(e.target.value)}
              placeholder="Caption (optional)"
              className="flex-1 text-sm px-3 py-2 rounded-lg outline-none"
              style={{ background: 'var(--bg)', color: 'var(--ink)', border: '1px solid var(--border)' }}
            />
            <button
              type="submit"
              disabled={upload.isPending}
              className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-40"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              {upload.isPending ? '…' : 'Upload'}
            </button>
          </div>
        )}
        {upload.isError && (
          <p className="text-xs" style={{ color: 'var(--error, #ef4444)' }}>{upload.error.message}</p>
        )}
      </form>
    </div>
  )
}
