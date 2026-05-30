import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireAuth, requireTier } from '../auth.server'
import { supabaseAdmin } from '../supabase.server'

// -----------------------------------------------
// GET /proposals
// -----------------------------------------------
export const getProposals = createServerFn({ method: 'GET' })
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from('proposals')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) {
      console.error('[getProposals] Supabase error:', JSON.stringify(error, null, 2))
      if (error.message?.includes('relation') && error.message?.includes('does not exist')) {
        throw new Error('Run SQL migration first')
      }
      throw error
    }
    return data ?? []
  })

// -----------------------------------------------
// POST /votes — cast a vote (1 $DOG = 1 vote, server-side balance snapshot)
// -----------------------------------------------
export const castVote = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    token:      z.string(),
    proposalId: z.string().uuid(),
    choice:     z.enum(['yes', 'no']),
  }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)

    // Balance from DB — not from client payload
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('dog_balance')
      .eq('address', address)
      .single()

    if (!profile) throw new Error('Profile not found — connect wallet first')
    if (profile.dog_balance === 0) throw new Error('You need $DOG to vote')

    // Validate proposal is still active
    const { data: proposal } = await supabaseAdmin
      .from('proposals')
      .select('id, status, closes_at')
      .eq('id', data.proposalId)
      .single()

    if (!proposal) throw new Error('Proposal not found')
    if (proposal.status !== 'active') throw new Error('Voting has closed for this proposal')
    if (new Date(proposal.closes_at) < new Date()) throw new Error('Voting deadline passed')

    const { error } = await supabaseAdmin.from('votes').insert({
      proposal_id:          data.proposalId,
      voter_address:        address,
      choice:               data.choice,
      dog_balance_snapshot: profile.dog_balance,
    })

    if (error?.code === '23505') throw new Error('You have already voted on this proposal')
    if (error) throw error

    return { success: true, dogVoted: profile.dog_balance }
  })

// -----------------------------------------------
// POST /votes/mine
// -----------------------------------------------
export const getMyVotes = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string() }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)

    const { data: votes, error } = await supabaseAdmin
      .from('votes')
      .select('proposal_id, choice')
      .eq('voter_address', address)

    if (error) throw error
    const record: Record<string, 'yes' | 'no'> = {}
    for (const v of votes ?? []) record[v.proposal_id] = v.choice as 'yes' | 'no'
    return record
  })

// -----------------------------------------------
// POST /proposals — create (requires DOG Holder: 1M+)
// -----------------------------------------------
export const createProposal = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    token:       z.string(),
    title:       z.string().min(1).max(200),
    description: z.string().min(1).max(2000),
    closesAt:    z.string(),
  }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)
    await requireTier(address, 1_000_000, 'DOG Holder')

    const { count } = await supabaseAdmin
      .from('proposals')
      .select('*', { count: 'exact', head: true })
    const code = `DOG-${(count ?? 0) + 1}`

    const { data: proposal, error } = await supabaseAdmin
      .from('proposals')
      .insert({
        code,
        title:          data.title,
        description:    data.description,
        author_address: address,
        closes_at:      data.closesAt,
      })
      .select()
      .single()

    if (error) throw error
    return proposal
  })
