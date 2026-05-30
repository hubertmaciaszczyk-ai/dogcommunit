import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireAuth, requireTier } from '../auth.server'
import { supabaseAdmin } from '../supabase.server'

// -----------------------------------------------
// GET /initiatives
// -----------------------------------------------
export const getInitiatives = createServerFn({ method: 'GET' })
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from('initiatives')
      .select(`
        *,
        profiles!initiatives_author_address_fkey (username, tier, dog_balance)
      `)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data ?? []
  })

// -----------------------------------------------
// GET my registrations + proof statuses
// -----------------------------------------------
export const getMyInitiativeState = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string() }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)

    const [{ data: regs }, { data: proofs }] = await Promise.all([
      supabaseAdmin
        .from('initiative_registrations')
        .select('initiative_id')
        .eq('user_address', address),
      supabaseAdmin
        .from('initiative_proofs')
        .select('initiative_id, status, points_awarded')
        .eq('user_address', address),
    ])

    const registrations: Record<string, boolean> = {}
    for (const r of regs ?? []) registrations[r.initiative_id] = true

    const proofStatus: Record<string, { status: string; points: number }> = {}
    for (const p of proofs ?? []) {
      proofStatus[p.initiative_id] = { status: p.status, points: p.points_awarded }
    }

    return { registrations, proofStatus }
  })

// -----------------------------------------------
// Register for an initiative
// -----------------------------------------------
export const registerForInitiative = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string(), initiativeId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)

    const { data: initiative } = await supabaseAdmin
      .from('initiatives')
      .select('min_dog, status')
      .eq('id', data.initiativeId)
      .single()

    if (!initiative) throw new Error('Initiative not found')
    if (initiative.status === 'completed') throw new Error('Initiative is already completed')

    if (initiative.min_dog > 0) {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('dog_balance')
        .eq('address', address)
        .single()
      if (!profile || profile.dog_balance < initiative.min_dog) {
        throw new Error(
          `Requires ${(initiative.min_dog / 1_000_000).toFixed(1)}M+ $DOG to register`,
        )
      }
    }

    const { error } = await supabaseAdmin
      .from('initiative_registrations')
      .insert({ initiative_id: data.initiativeId, user_address: address })

    if (error?.code === '23505') throw new Error('Already registered')
    if (error) throw error
    return { success: true }
  })

// -----------------------------------------------
// Submit proof screenshot (base64)
// -----------------------------------------------
export const submitProof = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    token:        z.string(),
    initiativeId: z.string().uuid(),
    fileBase64:   z.string().min(10),
    mimeType:     z.string().default('image/jpeg'),
  }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)

    const { data: reg } = await supabaseAdmin
      .from('initiative_registrations')
      .select('initiative_id')
      .eq('initiative_id', data.initiativeId)
      .eq('user_address', address)
      .maybeSingle()

    if (!reg) throw new Error('You must register before submitting proof')

    const base64Data = data.fileBase64.includes(',')
      ? data.fileBase64.split(',')[1]
      : data.fileBase64
    const fileBuffer = Buffer.from(base64Data, 'base64')
    const filePath = `proofs/${data.initiativeId}/${address}_${Date.now()}`

    const { error: uploadError } = await supabaseAdmin.storage
      .from('initiative-proofs')
      .upload(filePath, fileBuffer, { contentType: data.mimeType, upsert: true })

    if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`)

    const { data: { publicUrl } } = supabaseAdmin.storage
      .from('initiative-proofs')
      .getPublicUrl(filePath)

    const { error } = await supabaseAdmin.from('initiative_proofs').upsert(
      {
        initiative_id: data.initiativeId,
        user_address:  address,
        file_url:      publicUrl,
        status:        'pending',
      },
      { onConflict: 'initiative_id,user_address' },
    )

    if (error) throw error
    return { success: true, status: 'pending', message: 'Proof submitted — +10 pts pending review' }
  })

// -----------------------------------------------
// Create initiative (requires DOG Holder: 1M+)
// -----------------------------------------------
export const createInitiative = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    token:              z.string(),
    type:               z.enum(['GROUP_BUY', 'SOCIAL_PUSH', 'HOLD_EVENT', 'AWARENESS']),
    title:              z.string().min(1).max(200),
    description:        z.string().max(500).default(''),
    minDog:             z.number().min(0).default(0),
    targetDate:         z.string().default(''),
    targetParticipants: z.number().min(1).default(100),
  }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)
    await requireTier(address, 1_000_000, 'DOG Holder')

    const { data: initiative, error } = await supabaseAdmin
      .from('initiatives')
      .insert({
        type:                data.type,
        title:               data.title,
        description:         data.description,
        author_address:      address,
        min_dog:             data.minDog,
        target_date:         data.targetDate || null,
        target_participants: data.targetParticipants,
        status:              'upcoming',
      })
      .select()
      .single()

    if (error) throw error
    return initiative
  })
