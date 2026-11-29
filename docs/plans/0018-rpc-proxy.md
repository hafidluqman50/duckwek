# RPC proxy for the browser (no RPC key in the bundle)

| | |
|---|---|
| **Version** | 1.1 |
| **Status** | Approved by owner 2026-11-29 ("nomor 1 bisa") |
| **Date Created** | 2026-11-29 |
| **Last Updated** | 2026-11-29 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-11-29 | Initial plan, approved in the same message |
| 1.1 | 2026-11-29 | Verification record: `__tests__/rpc-proxy.mjs` against `next dev` with a mock upstream, 6 of 6 checks pass (forwarded unchanged, blocked method 403 and not forwarded, batch with one blocked method 403, oversized 413, batch of 21 400, invalid json 400). Not covered: the 503 case (upstream unset), the production build grep, and the real-wallet check of item 4 in §8. |

## Problem Statement

`NEXT_PUBLIC_*` variables are inlined into the browser bundle. The production frontend needs an authenticated mainnet RPC, and the owner does not accept a public RPC, so the RPC key must stay on the server. Production today has `NEXT_PUBLIC_RPC_URL` set to an empty string, and `lib/config.ts` then falls back to the public testnet RPC.

## Definition of Done

1. The browser never receives the RPC key: no `NEXT_PUBLIC_*` variable carries it.
2. `POST /api/rpc` forwards JSON-RPC to the server-only `RPC_UPSTREAM_URL`; only an allowlist of methods passes, a body over 16 KB, a batch over 20 calls or an invalid body is refused.
3. With no `NEXT_PUBLIC_RPC_URL` the app uses its own `/api/rpc`; with it set (staging) behaviour is unchanged.
4. Wallets that add the chain receive an absolute `…/api/rpc` URL.

## Feature Description

- New route handler `app/api/rpc/route.ts` (Next 16 Route Handler, `POST`).
- `lib/config.ts`: `RPC_URL = NEXT_PUBLIC_RPC_URL || <origin>/api/rpc`. The testnet default is removed.
- Allowed methods: read calls, gas and fee queries, receipts, logs, and `eth_sendRawTransaction` (a wallet that added the chain through this URL sends its signed transactions through it).
- Known limit: no per-IP rate limit; the key still pays for anything the allowlist permits. A limiter is a follow-up if abuse shows up.

## Impacted Files

- [NEW] `frontend/app/api/rpc/route.ts`. Reuse check: no API route exists in `app/`; the backend already holds an RPC, but the browser cannot call it without a new endpoint there and a second deploy, so a Next route is the smaller change.
- [NEW] `frontend/__tests__/rpc-proxy.mjs`: runs against `next dev` with a local mock upstream.
- `frontend/lib/config.ts`: `RPC_URL`.

## Code Shape

```ts
// route.ts
export async function POST(request: Request): Promise<Response>
// config.ts, before:  RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://testnet-rpc.monad.xyz'
// config.ts, after:   RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || `${origin}/api/rpc`
```
Call flow: wagmi/viem → `POST /api/rpc` → allowlist and size checks → `fetch(RPC_UPSTREAM_URL)` → response text returned unchanged.

## UI/UX Changes (Lo-Fi)

None.

## Flowchart

```
browser ─► /api/rpc ─► (method allowed? size ok?) ─no─► 403 / 413 / 400
                              │yes
                              ▼
                   RPC_UPSTREAM_URL (server env) ─► response
```

## Verification Plan

1. `__tests__/rpc-proxy.mjs`: an allowed call reaches the mock upstream unchanged; a blocked method returns 403 and never reaches it; an oversized body returns 413; a batch of 21 returns 400; an unset upstream returns 503.
2. `tsc --noEmit` clean; `grep` of the production build output finds no upstream key.
3. After deploy: `curl -X POST https://www.duckwek.xyz/api/rpc` with `eth_chainId` returns `0x8f` (143).
4. `UNVERIFIED`: whether MetaMask and Rabby accept `https://www.duckwek.xyz/api/rpc` as the RPC of the added chain (CORS from the extension). Resolved by adding the chain on a real wallet.
