import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'

type Mode = 'sign-in' | 'sign-up' | 'reset-sent'

async function resolveDestination(userId: string): Promise<'/room' | '/onboarding'> {
  const { data } = await supabase
    .from('members').select('space_id').eq('auth_user_id', userId).maybeSingle()
  return data ? '/room' : '/onboarding'
}

export default function AuthPage() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [error, setError]       = useState<string | null>(null)
  const [busy, setBusy]         = useState(false)

  if (!loading && session) return <Navigate to="/room" replace />

  function switchMode(next: 'sign-in' | 'sign-up') {
    setMode(next); setError(null); setPassword(''); setConfirm('')
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault()
    setError(null); setBusy(true)
    const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (err) { setError(err.message); return }
    if (data.user) navigate(await resolveDestination(data.user.id), { replace: true })
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) { setError('Passwords do not match'); return }
    setError(null); setBusy(true)
    const { data, error: err } = await supabase.auth.signUp({ email, password })
    setBusy(false)
    if (err) { setError(err.message); return }
    // identities empty = email already registered, prompt sign-in
    if (!data.user || data.user.identities?.length === 0) {
      setError('An account with that email already exists. Sign in instead.')
      switchMode('sign-in')
      return
    }
    navigate(await resolveDestination(data.user.id), { replace: true })
  }

  async function handleForgotPassword() {
    if (!email) { setError('Enter your email address above first.'); return }
    setError(null); setBusy(true)
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset`,
    })
    setBusy(false)
    if (err) { setError(err.message); return }
    setMode('reset-sent')
  }

  // Dev-only shortcut (password set in seed migration)
  async function handleDevLogin(devEmail: string) {
    const { data, error: err } = await supabase.auth.signInWithPassword({ email: devEmail, password: 'devhug2024' })
    if (err) { setError(err.message); return }
    if (data.user) navigate(await resolveDestination(data.user.id), { replace: true })
  }

  // ── Reset-sent confirmation ──
  if (mode === 'reset-sent') {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6" style={{ background: 'var(--bg)' }}>
        <div className="w-full max-w-sm text-center space-y-4">
          <p className="text-4xl">📬</p>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>Check your inbox</h2>
          <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>
            We sent a password-reset link to <strong style={{ color: 'var(--ink)' }}>{email}</strong>.
            Click it to set a new password.
          </p>
          <button
            onClick={() => setMode('sign-in')}
            className="text-sm"
            style={{ color: 'var(--accent)' }}
          >
            Back to sign in
          </button>
        </div>
      </div>
    )
  }

  const isSignUp = mode === 'sign-up'

  return (
    <div className="min-h-dvh flex items-center justify-center p-6" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-sm space-y-6">

        {/* Header */}
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-semibold" style={{ color: 'var(--ink)' }}>Hug 🤍</h1>
          <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>
            {isSignUp ? 'Create your account' : 'Welcome back'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={isSignUp ? handleSignUp : handleSignIn} className="space-y-3">
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{ background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--border)' }}
          />
          <input
            type="password"
            required
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{ background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--border)' }}
          />
          {isSignUp && (
            <input
              type="password"
              required
              autoComplete="new-password"
              placeholder="Confirm password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full px-4 py-3 rounded-xl outline-none"
              style={{ background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--border)' }}
            />
          )}

          {error && <p className="text-sm" style={{ color: '#f87171' }}>{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            {busy ? '…' : isSignUp ? 'Create account' : 'Sign in'}
          </button>

          {!isSignUp && (
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={busy}
              className="w-full text-sm py-1"
              style={{ color: 'var(--ink-muted)' }}
            >
              Forgot password?
            </button>
          )}
        </form>

        {/* Mode toggle */}
        <p className="text-center text-sm" style={{ color: 'var(--ink-muted)' }}>
          {isSignUp ? 'Already have an account? ' : 'New here? '}
          <button
            onClick={() => switchMode(isSignUp ? 'sign-in' : 'sign-up')}
            className="font-medium"
            style={{ color: 'var(--accent)' }}
          >
            {isSignUp ? 'Sign in' : 'Create account'}
          </button>
        </p>

        {/* Dev shortcuts */}
        {import.meta.env.DEV && (
          <div className="pt-4 space-y-2 border-t" style={{ borderColor: 'var(--border)' }}>
            {['test@hug.test', 'test2@hug.test'].map(e => (
              <button
                key={e}
                onClick={() => handleDevLogin(e)}
                className="w-full py-2 rounded-xl text-sm font-mono"
                style={{ background: 'var(--surface)', color: 'var(--ink-muted)', border: '1px dashed var(--border)' }}
              >
                dev: {e}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
