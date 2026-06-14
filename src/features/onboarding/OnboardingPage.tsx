import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Json } from '../../lib/database.types'

async function signOut() {
  await supabase.auth.signOut()
}

type Mode = 'choose' | 'create' | 'join'

interface StoredSpace {
  spaceName: string
  inviteCode: string
  memberName: string
}

function loadStoredSpace(): StoredSpace | null {
  try {
    const raw = localStorage.getItem('hug_space')
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export default function OnboardingPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [mode, setMode] = useState<Mode>('choose')
  const [spaceName, setSpaceName]     = useState('')
  const [displayName, setDisplayName] = useState('')
  const [inviteCode, setInviteCode]   = useState('')
  const [error, setError]             = useState<string | null>(null)
  const [submitting, setSubmitting]   = useState(false)

  const [prevSpace, setPrevSpace] = useState<StoredSpace | null>(null)
  const [startingFresh, setStartingFresh] = useState(false)

  useEffect(() => {
    setPrevSpace(loadStoredSpace())
  }, [])

  async function handleStartFresh() {
    setStartingFresh(true)
    try {
      // Actually leave the space in the DB so the user can create/join a new one.
      // If they're not in a space this is a no-op.
      await supabase.rpc('leave_my_space', {})
      qc.clear()
      localStorage.removeItem('hug_space')
      setPrevSpace(null)
      setError(null)
    } finally {
      setStartingFresh(false)
    }
  }

  async function handleRejoin() {
    if (!prevSpace) return
    setError(null); setSubmitting(true)
    try {
      const { data, error: rpcErr } = await supabase.rpc('join_my_space', {
        p_invite_code: prevSpace.inviteCode,
        p_display_name: prevSpace.memberName,
      })
      if (rpcErr) { setError(rpcErr.message); return }
      const result = data as (Json & { error?: string }) | null
      if (result?.error === 'invalid_code' || result?.error === 'space_full') {
        localStorage.removeItem('hug_space')
        setPrevSpace(null)
        setError('That space is no longer available. Create a new one or join with a code.')
        return
      }
      if (result?.error) { setError('Something went wrong, try again'); return }
      qc.clear()
      navigate('/room', { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError(null); setSubmitting(true)
    try {
      const { data, error: rpcErr } = await supabase.rpc('create_my_space', {
        p_space_name: spaceName,
        p_display_name: displayName,
      })
      if (rpcErr) { setError(rpcErr.message); return }
      const result = data as (Json & { error?: string; invite_code?: string }) | null
      if (result?.error === 'not_authenticated') { navigate('/auth', { replace: true }); return }
      if (result?.error === 'already_in_space')  { qc.clear(); navigate('/room', { replace: true }); return }
      if (result?.error) { setError('Failed to create space'); return }
      // Save now so rejoin works even if user leaves before RoomPage's spaceInfo loads
      if (result?.invite_code) {
        localStorage.setItem('hug_space', JSON.stringify({
          spaceName, inviteCode: result.invite_code, memberName: displayName,
        }))
      }
      qc.clear()
      navigate('/room', { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault()
    setError(null); setSubmitting(true)
    try {
      const { data, error: rpcErr } = await supabase.rpc('join_my_space', {
        p_invite_code: inviteCode.trim().toUpperCase(),
        p_display_name: displayName,
      })
      if (rpcErr) { setError(rpcErr.message); return }
      const result = data as (Json & { error?: string }) | null
      if (result?.error === 'not_authenticated') { navigate('/auth', { replace: true }); return }
      if (result?.error === 'invalid_code')      { setError('Invalid invite code'); return }
      if (result?.error === 'space_full')        { setError('That space already has two members'); return }
      if (result?.error) { setError('Failed to join space'); return }
      // Save now — spaceName is blank and will be filled in by RoomPage once it loads
      localStorage.setItem('hug_space', JSON.stringify({
        spaceName: '', inviteCode: inviteCode.trim().toUpperCase(), memberName: displayName,
      }))
      qc.clear()
      navigate('/room', { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center p-6" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-2xl font-semibold text-center" style={{ color: 'var(--ink)' }}>
          Welcome to Hug 🤍
        </h1>

        {/* ── Rejoin shortcut ── */}
        {prevSpace && mode === 'choose' && (
          <div
            className="rounded-2xl p-4 space-y-3"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
          >
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                Back to {prevSpace.spaceName || 'your space'}?
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                Rejoin as {prevSpace.memberName}
              </p>
            </div>
            {error && <p className="text-xs" style={{ color: '#f87171' }}>{error}</p>}
            <div className="flex gap-2">
              <button
                onClick={handleRejoin}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium disabled:opacity-60"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                {submitting ? '…' : `Rejoin`}
              </button>
              <button
                onClick={handleStartFresh}
                disabled={startingFresh}
                className="px-4 py-2.5 rounded-xl text-sm disabled:opacity-50"
                style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--ink-muted)', border: '1px solid var(--border)' }}
              >
                {startingFresh ? '…' : 'Start fresh'}
              </button>
            </div>
          </div>
        )}

        {/* ── Normal flow ── */}
        {(!prevSpace || mode !== 'choose') && (
          <>
            {mode === 'choose' && (
              <div className="space-y-3">
                <button
                  onClick={() => setMode('create')}
                  className="w-full py-3 rounded-xl font-medium"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  Create a new space
                </button>
                <button
                  onClick={() => setMode('join')}
                  className="w-full py-3 rounded-xl font-medium border"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                >
                  Join with an invite code
                </button>
              </div>
            )}

            {mode === 'create' && (
              <form onSubmit={handleCreate} className="space-y-4">
                <Field label="Space name"  value={spaceName}    onChange={setSpaceName}    placeholder="Our cozy corner" />
                <Field label="Your name"   value={displayName}  onChange={setDisplayName}  placeholder="IK" />
                {error && <p className="text-sm" style={{ color: '#f87171' }}>{error}</p>}
                <button type="submit" disabled={submitting} className="w-full py-3 rounded-xl font-medium disabled:opacity-60" style={{ background: 'var(--accent)', color: '#fff' }}>
                  {submitting ? 'Creating…' : 'Create space'}
                </button>
                <button type="button" onClick={() => { setMode('choose'); setError(null) }} className="w-full text-sm" style={{ color: 'var(--ink-muted)' }}>
                  ← Back
                </button>
              </form>
            )}

            {mode === 'join' && (
              <form onSubmit={handleJoin} className="space-y-4">
                <Field label="Invite code" value={inviteCode}   onChange={setInviteCode}   placeholder="ABC123" />
                <Field label="Your name"   value={displayName}  onChange={setDisplayName}  placeholder="CDeb" />
                {error && <p className="text-sm" style={{ color: '#f87171' }}>{error}</p>}
                <button type="submit" disabled={submitting} className="w-full py-3 rounded-xl font-medium disabled:opacity-60" style={{ background: 'var(--accent)', color: '#fff' }}>
                  {submitting ? 'Joining…' : 'Join space'}
                </button>
                <button type="button" onClick={() => { setMode('choose'); setError(null) }} className="w-full text-sm" style={{ color: 'var(--ink-muted)' }}>
                  ← Back
                </button>
              </form>
            )}
          </>
        )}

        {/* Back link when prevSpace card is showing but user wants to switch modes */}
        {prevSpace && mode !== 'choose' && (
          <button onClick={() => { setMode('choose'); setError(null) }} className="w-full text-sm text-center" style={{ color: 'var(--ink-muted)' }}>
            ← Back
          </button>
        )}

        {/* Let user access create/join even when rejoin card is shown */}
        {prevSpace && mode === 'choose' && (
          <div className="flex gap-3 justify-center">
            <button onClick={() => { setMode('create'); setError(null) }} className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Create new space
            </button>
            <span style={{ color: 'var(--border)' }}>·</span>
            <button onClick={() => { setMode('join'); setError(null) }} className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Join with code
            </button>
          </div>
        )}

        {/* Sign out — always visible */}
        <button
          onClick={signOut}
          className="w-full text-xs text-center pt-2"
          style={{ color: 'var(--ink-muted)' }}
        >
          Sign out
        </button>
      </div>
    </div>
  )
}

function Field({ label, value, onChange, placeholder }: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder: string
}) {
  return (
    <div className="space-y-1">
      <label className="text-sm" style={{ color: 'var(--ink-muted)' }}>{label}</label>
      <input
        type="text"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-xl outline-none"
        style={{ background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--border)' }}
      />
    </div>
  )
}
