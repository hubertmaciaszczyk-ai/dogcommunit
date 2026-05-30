import { useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'

// -----------------------------------------------
// Feed — new posts from other users
// -----------------------------------------------
export function useRealtimeFeed(onNewPost: (post: Record<string, unknown>) => void) {
  const stable = useCallback(onNewPost, [])

  useEffect(() => {
    const channel = supabase
      .channel('realtime:posts')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'posts' },
        (payload) => stable(payload.new as Record<string, unknown>),
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [stable])
}

// -----------------------------------------------
// Governance — live vote totals for a proposal
// -----------------------------------------------
export function useRealtimeProposal(
  proposalId: string | null,
  onUpdate: (data: Record<string, unknown>) => void,
) {
  const stable = useCallback(onUpdate, [])

  useEffect(() => {
    if (!proposalId) return

    const channel = supabase
      .channel(`realtime:proposal:${proposalId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'proposals',
          filter: `id=eq.${proposalId}`,
        },
        (payload) => stable(payload.new as Record<string, unknown>),
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [proposalId, stable])
}

// -----------------------------------------------
// Initiatives — participant count updates
// -----------------------------------------------
export function useRealtimeInitiative(
  initiativeId: string | null,
  onUpdate: (data: Record<string, unknown>) => void,
) {
  const stable = useCallback(onUpdate, [])

  useEffect(() => {
    if (!initiativeId) return

    const channel = supabase
      .channel(`realtime:initiative:${initiativeId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'initiatives',
          filter: `id=eq.${initiativeId}`,
        },
        (payload) => stable(payload.new as Record<string, unknown>),
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [initiativeId, stable])
}
