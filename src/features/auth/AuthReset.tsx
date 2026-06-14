import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

export default function AuthReset() {
  const navigate = useNavigate()
  const [ready, setReady]       = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [error, setError]       = useState<string | null>(null)
  const [busy, setBusy]         = useState(false)
  const [done, setDone]         = useState(false)

  useEffect(() => {
    // If the callback already exchanged the token, there's a live session.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') setReady(true)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) { setError('Passwords do not match'); return }
    setError(null); setBusy(true)
    const { error: err } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (err) { setError(err.message); return }
    setDone(true)
    setTimeout(() => navigate('/room', { replace: true }), 1500)
  }

  if (done) {
    return (
      <div className="min-h-dvh flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <p style={{ color: 'var(--ink-muted)' }}>Password updated — taking you in…</p>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="min-h-dvh flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <p style={{ color: 'var(--ink-muted)' }}>Verifying reset link…</p>
      </div>
    )
  }

  return (
    <div className="min-h-dvh flex items-center justify-center p-6" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-semibold" style={{ color: 'var(--ink)' }}>Hug 🤍</h1>
          <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>Set a new password</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            required
            autoComplete="new-password"
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{ background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--border)' }}
          />
          <input
            type="password"
            required
            autoComplete="new-password"
            placeholder="Confirm new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{ background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--border)' }}
          />

          {error && <p className="text-sm" style={{ color: '#f87171' }}>{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            {busy ? '…' : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  )
}
