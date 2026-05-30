import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireAuth } from '../auth.server'
import { supabaseAdmin } from '../supabase.server'

// -----------------------------------------------
// GET /posts — public feed, newest first
// -----------------------------------------------
export const getPosts = createServerFn({ method: 'GET' })
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from('posts')
      .select(`
        id, content, tags, like_count, created_at,
        author_address,
        profiles!posts_author_address_fkey (
          username, avatar_url, dog_balance, tier, community_points
        )
      `)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) throw error
    return data ?? []
  })

// -----------------------------------------------
// POST /posts — create a new post
// -----------------------------------------------
export const createPost = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    token:   z.string(),
    content: z.string().min(1).max(280),
    tags:    z.array(z.string()).default([]),
  }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)

    const { data: post, error } = await supabaseAdmin
      .from('posts')
      .insert({ author_address: address, content: data.content.trim(), tags: data.tags })
      .select()
      .single()

    if (error) throw error
    return post
  })

// -----------------------------------------------
// POST /likes — toggle like on a post
// -----------------------------------------------
export const toggleLike = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string(), postId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)

    const { data: existing } = await supabaseAdmin
      .from('likes')
      .select('post_id')
      .eq('post_id', data.postId)
      .eq('voter_address', address)
      .maybeSingle()

    if (existing) {
      await supabaseAdmin
        .from('likes')
        .delete()
        .eq('post_id', data.postId)
        .eq('voter_address', address)
      return { liked: false }
    }

    await supabaseAdmin
      .from('likes')
      .insert({ post_id: data.postId, voter_address: address })
    return { liked: true }
  })

// -----------------------------------------------
// POST /likes/mine — which posts the current user liked
// -----------------------------------------------
export const getLikedPosts = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string() }))
  .handler(async ({ data }) => {
    const address = await requireAuth(data.token)

    const { data: likes, error } = await supabaseAdmin
      .from('likes')
      .select('post_id')
      .eq('voter_address', address)

    if (error) throw error
    return (likes ?? []).map((l) => l.post_id) as string[]
  })
