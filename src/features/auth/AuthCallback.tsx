import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

async function resolveDestination(userId: string): Promise<'/room' | '/onboarding'> {
  const { data } = await supabase
    .from('members')
    .select('space_id')
    .eq('auth_user_id', userId)
    .maybeSingle()
  return data ? '/room' : '/onboarding'
}

export default function AuthCallback() {
  const navigate = useNavigate()

  useEffect(() => {
    // Use onAuthStateChange so we wait for the PKCE code exchange to complete
    // before reading the session. getSession() can return null during the
    // async exchange window.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        // Password-reset link: send to the reset form, not the room
        if (event === 'PASSWORD_RECOVERY') {
          navigate('/auth/reset', { replace: true })
          return
        }
        if (session) {
          const dest = await resolveDestination(session.user.id)
          navigate(dest, { replace: true })
          return
        }
        // INITIAL_SESSION with no session and no auth params in URL → send to auth
        if (event === 'INITIAL_SESSION') {
          const hasAuthParams =
            window.location.search.includes('code=') ||
            window.location.hash.includes('access_token')
          if (!hasAuthParams) navigate('/auth', { replace: true })
          // otherwise wait — SIGNED_IN will fire after the exchange
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [navigate])

  return (
    <div className="min-h-dvh flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <p style={{ color: 'var(--ink-muted)' }}>Signing you in…</p>
    </div>
  )
}
