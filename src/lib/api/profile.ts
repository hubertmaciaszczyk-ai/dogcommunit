import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireAuth } from '../auth.server'
import { supabaseAdmin } from '../supabase.server'

export const getProfile = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ address: z.string() }))
  .handler(async ({ data }) => {
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('address', data.address)
      .single()
    if (error) throw error
    return profile
  })

export const updateProfile = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    token:        z.string(),
    username:     z.string().max(24).optional(),
    bio:          z.string().max(160).optional(),
    skills:       z.array(z.string()).max(8).optional(),
    avatarBase64: z.string().optional(),
  }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)

    let avatarUrl: string | undefined

    if (data.avatarBase64) {
      const [header, raw] = data.avatarBase64.includes(',')
        ? data.avatarBase64.split(',')
        : ['data:image/jpeg;base64', data.avatarBase64]
      const mimeMatch = header.match(/data:([^;]+);/)
      const mimeType  = mimeMatch?.[1] ?? 'image/jpeg'
      const ext       = mimeType.split('/')[1] ?? 'jpg'
      const buffer    = Buffer.from(raw, 'base64')
      const path      = `avatars/${address}.${ext}`

      const { error: uploadError } = await supabaseAdmin.storage
        .from('avatars')
        .upload(path, buffer, { contentType: mimeType, upsert: true })

      if (uploadError) throw new Error(`Avatar upload failed: ${uploadError.message}`)

      const { data: { publicUrl } } = supabaseAdmin.storage
        .from('avatars')
        .getPublicUrl(path)
      avatarUrl = publicUrl
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (data.username !== undefined) updates.username   = data.username
    if (data.bio      !== undefined) updates.bio        = data.bio
    if (data.skills   !== undefined) updates.skills     = data.skills
    if (avatarUrl)                   updates.avatar_url = avatarUrl

    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .update(updates)
      .eq('address', address)
      .select()
      .single()

    if (error) throw error
    return profile
  })

export const getProfileStats = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string() }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)

    const [
      { count: postCount },
      { count: voteCount },
      { count: initiativeCount },
      { data: proofs },
    ] = await Promise.all([
      supabaseAdmin.from('posts').select('*', { count: 'exact', head: true }).eq('author_address', address),
      supabaseAdmin.from('votes').select('*', { count: 'exact', head: true }).eq('voter_address', address),
      supabaseAdmin.from('initiative_registrations').select('*', { count: 'exact', head: true }).eq('user_address', address),
      supabaseAdmin.from('initiative_proofs').select('status, points_awarded').eq('user_address', address),
    ])

    const approved     = (proofs ?? []).filter((p) => p.status === 'approved')
    const pointsEarned = approved.reduce((s, p) => s + (p.points_awarded ?? 0), 0)

    return {
      postCount:       postCount       ?? 0,
      voteCount:       voteCount       ?? 0,
      initiativeCount: initiativeCount ?? 0,
      proofCount:      approved.length,
      pointsEarned,
    }
  })
