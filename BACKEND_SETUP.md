# Backend Setup — DOG Community Hub

## Prerequisites
- Node 22+, npm
- A free [Supabase](https://supabase.com) account

---

## Step 1 — Create Supabase project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**
2. Choose region closest to your users
3. Copy from **Project Settings → API**:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public` key → `VITE_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

---

## Step 2 — Fill in `.env.local`

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
UNISAT_API_KEY=your_key          # optional — Hiro API is used as fallback
JWT_SECRET=                      # run: openssl rand -hex 32
```

---

## Step 3 — Run database migration

In **Supabase Dashboard → SQL Editor**, paste and run:

```
supabase/migrations/001_initial_schema.sql
```

This creates all tables, triggers, RLS policies, and seeds the 3 governance proposals.

---

## Step 4 — Create Storage buckets

In **Supabase Dashboard → SQL Editor**, paste and run:

```
supabase/storage.sql
```

Creates:
- `avatars` — public, 2MB limit, images only
- `initiative-proofs` — private, 5MB limit, images only

---

## Step 5 — Enable Realtime

In **Supabase Dashboard → Database → Replication**, enable for:
- `posts`
- `proposals`
- `initiatives`

---

## Step 6 — (Optional) Unisat API key

Get a free key at [developer.unisat.io](https://developer.unisat.io).
Add to `.env.local` as `UNISAT_API_KEY` (no `VITE_` prefix — kept server-side).

---

## Step 7 — Run the app

```bash
npm run dev
# → http://localhost:8080
```

---

## What's wired to the backend vs still using mock data

| Feature | Status |
|---|---|
| Wallet auth (sign message → JWT) | ✅ Wired — `src/lib/api/auth.ts` |
| Balance fetch (Unisat → Hiro → dogdata.xyz) | ✅ Wired — `src/lib/balance.ts` |
| Price fetch (CoinGecko) | ✅ Wired |
| Governance proposals + voting | ✅ API ready — pages still use mock data |
| Feed posts + likes | ✅ API ready — pages still use mock data |
| Initiatives + registrations + proofs | ✅ API ready — pages still use mock data |
| Business Club (members, opportunities) | ✅ API ready — pages still use mock data |
| User profiles (bio, skills, avatar) | ✅ API ready — pages still use mock data |
| Supabase Realtime (live feed/votes) | ✅ Hook ready — `src/hooks/useRealtime.ts` |

### Migrating a page from mock data to the backend

Pattern for each page (example: Feed):

```tsx
// 1. Import the server function
import { getPosts } from '@/lib/api/posts'

// 2. Load data with TanStack Query
const { data: posts = [] } = useQuery({
  queryKey: ['posts'],
  queryFn: () => getPosts(),
  staleTime: 30_000,
})

// 3. Pass token for authenticated actions
const token = useAppStore(s => s.wallet.token)
await createPost({ data: { token, content, tags } })
```

---

## Security model

```
Browser                     Server (createServerFn)        Supabase
──────                      ───────────────────────        ────────
LaserEyes.signMessage()  →  verifySignature()          →  mark nonce used
                        ←   issueJWT(address)
JWT in Zustand store     →  verifyJWT(token)
                            fetchDogBalance(address)   →  Hiro API
                            tier check (server-side)
                            supabaseAdmin.from(...)    →  PostgreSQL (bypasses RLS)
```

**Key security properties:**
- JWT secret never leaves the server (`process.env.JWT_SECRET`, no `VITE_` prefix)
- Supabase service role key never reaches the browser (`.server.ts` suffix)
- Tier gating enforced server-side in every API handler — not just client-side
- Balance snapshot saved at vote time — prevents balance-manipulation attacks
- Nonces are single-use and expire after 5 minutes
- `bitcoinjs-message` signature verification included; dev-mode fallback logs a warning

---

## Architecture diagram

```
┌──────────────────────────────────────────────────────────┐
│  React Client (TanStack Router)                          │
│  Zustand store  ←  wallet.token (JWT, persisted)         │
│  useRealtime.ts ←  Supabase Realtime WebSocket           │
└──────────────────────────┬───────────────────────────────┘
                           │  createServerFn calls
┌──────────────────────────▼───────────────────────────────┐
│  TanStack Start Server Layer  (Node / Cloudflare Workers) │
│  src/lib/api/                                             │
│  ├── auth.ts        ← getNonce, verifyAndLogin            │
│  ├── posts.ts       ← getPosts, createPost, toggleLike    │
│  ├── governance.ts  ← getProposals, castVote              │
│  ├── initiatives.ts ← getInitiatives, registerFor...      │
│  ├── business.ts    ← getEliteMembers, createOpportunity  │
│  └── profile.ts     ← getProfile, updateProfile          │
│  src/lib/                                                 │
│  ├── auth.server.ts ← JWT, nonce, verifySignature         │
│  └── supabase.server.ts ← admin client (service role)     │
└──────────────────────────┬───────────────────────────────┘
                           │
┌──────────────────────────▼───────────────────────────────┐
│  Supabase (PostgreSQL + Realtime + Storage)               │
│  Tables: profiles, posts, likes, proposals, votes,        │
│          initiatives, initiative_registrations,           │
│          initiative_proofs, opportunities,                │
│          opportunity_interests, auth_nonces               │
│  Storage: avatars (public), initiative-proofs (private)   │
└──────────────────────────────────────────────────────────┘
```
