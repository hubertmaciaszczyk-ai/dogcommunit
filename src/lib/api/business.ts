import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireAuth, requireTier } from '../auth.server'
import { supabaseAdmin } from '../supabase.server'

const ELITE_MIN = 10_000_000

async function requireElite(token: string) {
  const address = await requireAuth(token)
  await requireTier(address, ELITE_MIN, 'DOG Elite')
  return address
}

export const getEliteMembers = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string() }))
  .handler(async ({ data }) => {
    await requireElite(data.token)
    const { data: members, error } = await supabaseAdmin
      .from('profiles')
      .select('address, username, avatar_url, dog_balance, bio, skills, community_points')
      .gte('dog_balance', ELITE_MIN)
      .order('dog_balance', { ascending: false })
    if (error) throw error
    return members ?? []
  })

export const getOpportunities = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string() }))
  .handler(async ({ data }) => {
    await requireElite(data.token)
    const { data: opps, error } = await supabaseAdmin
      .from('opportunities')
      .select(`*, profiles!opportunities_author_address_fkey (username, tier, dog_balance)`)
      .order('created_at', { ascending: false })
    if (error) throw error
    return opps ?? []
  })

export const createOpportunity = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    token:       z.string(),
    type:        z.enum(['INVESTMENT', 'PARTNERSHIP', 'SERVICE', 'JOB', 'COLLAB']),
    title:       z.string().min(1).max(200),
    description: z.string().max(300).default(''),
    sectors:     z.array(z.string()).default([]),
    details:     z.string().default(''),
  }))
  .handler(async ({ data }) => {
    const address = await requireElite(data.token)
    const { data: opp, error } = await supabaseAdmin
      .from('opportunities')
      .insert({
        type:           data.type,
        title:          data.title,
        description:    data.description,
        author_address: address,
        sectors:        data.sectors,
        details:        data.details,
      })
      .select()
      .single()
    if (error) throw error
    return opp
  })

export const expressInterest = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string(), opportunityId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const address = await requireElite(data.token)
    const { error } = await supabaseAdmin
      .from('opportunity_interests')
      .insert({ opportunity_id: data.opportunityId, user_address: address })
    if (error?.code === '23505') throw new Error('Already expressed interest')
    if (error) throw error
    return { success: true }
  })

export const getMyInterests = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string() }))
  .handler(async ({ data }) => {
    const address = await requireElite(data.token)
    const { data: interests, error } = await supabaseAdmin
      .from('opportunity_interests')
      .select('opportunity_id')
      .eq('user_address', address)
    if (error) throw error
    return (interests ?? []).map((i) => i.opportunity_id) as string[]
  })
