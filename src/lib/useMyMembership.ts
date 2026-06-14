import { useQuery } from '@tanstack/react-query'
import { useAuth } from './auth'
import { supabase } from './supabase'

export function useMyMembership() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['myMembership', user?.id],
    queryFn: async () => {
      if (!user) return null
      // Use limit(1) instead of maybeSingle() so duplicate rows (user in 2 spaces)
      // don't cause maybeSingle to return {data:null} and trigger a false redirect.
      const { data } = await supabase
        .from('members')
        .select('id, space_id, name, color, emoji')
        .eq('auth_user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
      return data?.[0] ?? null
    },
    enabled: !!user,
    staleTime: Infinity,
  })
}
