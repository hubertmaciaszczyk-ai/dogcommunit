import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { generateNonce, verifySignature, issueJWT, verifyJWT, buildSignMessage } from '../auth.server'
import { fetchDogBalance, fetchDogPrice } from '../balance'
import { supabaseAdmin } from '../supabase.server'
import { getTier } from '../tiers'

// -----------------------------------------------
// Step 1 — request nonce to sign
// -----------------------------------------------
export const getNonce = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ address: z.string().min(10) }))
  .handler(async ({ data }) => {
    const nonce = await generateNonce(data.address)
    const message = buildSignMessage(data.address, nonce)
    return { nonce, message }
  })

// -----------------------------------------------
// Step 2 — verify signature, upsert profile, issue JWT
// -----------------------------------------------
export const verifyAndLogin = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    address:   z.string(),
    nonce:     z.string(),
    signature: z.string(),
  }))
  .handler(async ({ data }) => {
    const isValid = await verifySignature(data.address, data.nonce, data.signature)
    if (!isValid) throw new Error('Invalid wallet signature')

    const [{ balance, source }, price] = await Promise.all([
      fetchDogBalance(data.address),
      fetchDogPrice(),
    ])
    const tier = getTier(balance)

    await supabaseAdmin.from('profiles').upsert(
      {
        address: data.address,
        dog_balance: balance,
        tier,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'address', ignoreDuplicates: false },
    )

    const token = await issueJWT(data.address)
    return { token, address: data.address, balance, tier, balanceSource: source, dogPrice: price }
  })

// -----------------------------------------------
// Refresh balance — called every 5 min while connected
// -----------------------------------------------
export const refreshBalanceServer = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string() }))
  .handler(async ({ data }) => {
    const payload = await verifyJWT(data.token)
    if (!payload) throw new Error('Unauthorized')

    const [{ balance, source }, price] = await Promise.all([
      fetchDogBalance(payload.address),
      fetchDogPrice(),
    ])
    const tier = getTier(balance)

    await supabaseAdmin
      .from('profiles')
      .update({ dog_balance: balance, tier, updated_at: new Date().toISOString() })
      .eq('address', payload.address)

    return { balance, tier, source, dogPrice: price }
  })
