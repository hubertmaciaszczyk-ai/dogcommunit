import { createClient } from '@supabase/supabase-js'

// VITE_ prefix → bundled into client AND server (safe: anon key is public by design).
// RLS in Postgres enforces access control; the anon key alone grants nothing extra.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string

console.log('[supabase] env check:', {
  VITE_SUPABASE_URL: SUPABASE_URL ? 'defined' : 'undefined',
  VITE_SUPABASE_ANON_KEY: SUPABASE_ANON_KEY ? 'defined' : 'undefined',
})

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn('[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set — Supabase features disabled.')
}

export const supabase = createClient(
  SUPABASE_URL ?? 'https://placeholder.supabase.co',
  SUPABASE_ANON_KEY ?? 'placeholder',
)

export async function testConnection() {
  const { data, error } = await supabase.from('profiles').select('count')
  console.log('[supabase] connection test:', { data, error })
}
