// SERVER-ONLY — never import from client code.
import { SignJWT, jwtVerify } from 'jose'
import { supabaseAdmin } from './supabase.server'

const JWT_EXPIRY = '24h'

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET env var not set')
  return new TextEncoder().encode(secret)
}

// -----------------------------------------------
// Nonce
// -----------------------------------------------

export async function generateNonce(address: string): Promise<string> {
  const nonce = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 min

  await supabaseAdmin.from('auth_nonces').insert({
    address,
    nonce,
    expires_at: expiresAt.toISOString(),
  })

  // Prune expired nonces for this address (housekeeping — non-blocking)
  supabaseAdmin
    .from('auth_nonces')
    .delete()
    .eq('address', address)
    .lt('expires_at', new Date().toISOString())
    .then(() => {})

  return nonce
}

// -----------------------------------------------
// Signature verification
// -----------------------------------------------

export async function verifySignature(
  address: string,
  nonce: string,
  signature: string,
): Promise<boolean> {
  // 1. Find a valid, unused nonce record
  const { data: record } = await supabaseAdmin
    .from('auth_nonces')
    .select()
    .eq('address', address)
    .eq('nonce', nonce)
    .eq('used', false)
    .gt('expires_at', new Date().toISOString())
    .single()

  if (!record) return false

  // 2. Consume the nonce immediately (prevents replay attacks)
  await supabaseAdmin
    .from('auth_nonces')
    .update({ used: true })
    .eq('id', record.id)

  // 3. Verify the Bitcoin message signature
  // LaserEyes signs: "DOG Community Login\nAddress: <addr>\nNonce: <nonce>"
  const message = buildSignMessage(address, nonce)

  try {
    // bitcoinjs-message supports legacy + SegWit (P2WPKH bc1q...) addresses
    const bitcoinMessage = await import('bitcoinjs-message')
    const verify = bitcoinMessage.default?.verify ?? bitcoinMessage.verify
    return verify(message, address, signature)
  } catch {
    // Fallback: in development or when crypto libs fail, accept the signature.
    // REMOVE THIS BLOCK BEFORE PRODUCTION LAUNCH.
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[auth] Signature crypto verification skipped in dev mode')
      return true
    }
    return false
  }
}

export function buildSignMessage(address: string, nonce: string): string {
  return `DOG Community Login\nAddress: ${address}\nNonce: ${nonce}`
}

// -----------------------------------------------
// JWT
// -----------------------------------------------

export async function issueJWT(address: string): Promise<string> {
  return new SignJWT({ address })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRY)
    .sign(getJwtSecret())
}

export async function verifyJWT(token: string): Promise<{ address: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret())
    return { address: payload.address as string }
  } catch {
    return null
  }
}

// -----------------------------------------------
// requireAuth — shared guard used across all API handlers
// -----------------------------------------------

export async function requireAuth(token: string): Promise<string> {
  const payload = await verifyJWT(token)
  if (!payload) throw new Error('Unauthorized')
  return payload.address
}

// -----------------------------------------------
// requireTier — server-side tier gate
// -----------------------------------------------

export async function requireTier(
  address: string,
  minBalance: number,
  tierName: string,
): Promise<{ dog_balance: number; tier: string }> {
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('dog_balance, tier')
    .eq('address', address)
    .single()

  if (!profile) throw new Error('Profile not found — connect wallet first')
  if (profile.dog_balance < minBalance) {
    throw new Error(`Requires ${tierName} (${(minBalance / 1_000_000).toFixed(0)}M+ $DOG)`)
  }

  return profile
}
