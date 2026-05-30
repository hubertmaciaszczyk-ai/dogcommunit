// SERVER-ONLY — the .server.ts suffix prevents Vite from bundling this into the
// client. Never import this file from a non-.server.ts module or a React component.
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = (process.env.VITE_SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL) as string
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string

if (!SERVICE_ROLE_KEY) {
  console.warn('[supabase.server] SUPABASE_SERVICE_ROLE_KEY not set — admin operations will fail.')
}

// Service role bypasses RLS — only use inside createServerFn handlers.
export const supabaseAdmin = createClient(
  SUPABASE_URL ?? 'https://placeholder.supabase.co',
  SERVICE_ROLE_KEY ?? 'placeholder',
  { auth: { autoRefreshToken: false, persistSession: false } },
)
