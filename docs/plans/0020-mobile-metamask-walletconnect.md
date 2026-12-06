# Mobile MetaMask: Route the Sign Step Through WalletConnect

| | |
|---|---|
| **Version** | 1.0 |
| **Status** | Draft |
| **Date Created** | 2026-11-30 |
| **Last Updated** | 2026-11-30 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-11-30 | Initial draft. Owner report (2026-11-30): on desktop the sign-in permit can be signed; on a phone it cannot. Continues the open items P5 and P10 of plan 0016. |

---

## 1. Problem Statement

Owner report, 2026-11-30:

- **Desktop:** connecting a wallet and signing the EIP-712 permit at sign-in works.
- **Phone:** connecting works, but the permit sign step does not (option labelled "MetaMask").
- **Workaround the owner used:** connect through the `WalletConnect` option instead, which signs fine.

This is not a new problem. Plan 0016 already recorded it:

- **0016 P5 (v1.2):** "on a phone the RainbowKit MetaMask button uses the MetaMask SDK connector, not WalletConnect (RainbowKit 2.2.11, `metaMaskWallet`: `shouldUseMetaMaskConnector = isMetaMaskInjected || isMobile()`), so the missing WalletConnect project id is not the cause of the Android failure."
- **0016 P10:** "The phone error `-32602 invalid parameter, must provide an Ethereum address` on sign comes from the MetaMask app itself … The cause is OPEN."

Both were left open. This plan closes them by removing the MetaMask SDK mobile path and sending MetaMask, on every platform, through WalletConnect — the path the owner has confirmed works.

### 1.1 Root cause

`frontend/lib/wagmi.ts:18-21` lists `metaMaskWallet` and `walletConnectWallet`. RainbowKit 2.2.11 (`node_modules/@rainbow-me/rainbowkit/dist/wallets/walletConnectors/chunk-BQHQU37S.js:69-70`) resolves the two options very differently:

```js
const shouldUseWalletConnect = !isMetaMaskInjected && !isMobile();
const shouldUseMetaMaskConnector = isMetaMaskInjected || isMobile();
```

| Platform | `metaMaskWallet` becomes | Sign result |
|---|---|---|
| Desktop, extension injected | MetaMask SDK over the injected provider | works (owner) |
| Desktop, no extension | WalletConnect QR | works |
| **Phone** | **MetaMask SDK, headless deeplink** (`@metamask/sdk@0.33.1`, transitive) | **connect works, `eth_signTypedData_v4` fails** |
| Any, `walletConnectWallet` | WalletConnect v2 directly | works (owner's workaround) |

The sign-in signature is an EIP-712 USDC `Permit`: typed data built at `backend/app/Chain/TypedData.ts:7-17`, signed in `frontend/contexts/SessionContext.tsx:129-133` (`walletSigner.signTypedData` → `wagmiSignTypedData`) called from `SessionContext.tsx:202-205`. On the phone the request goes through the MetaMask SDK deeplink session, and that `eth_signTypedData_v4` request is the one that dies. On desktop the same request goes over the injected provider, so it succeeds. That asymmetry is exactly the owner's report.

### 1.2 Not the cause

- The WalletConnect project id (`lib/config.ts:5`): the Android failure exists with it set (0016 v1.2). It matters for the WalletConnect option, not for the MetaMask SDK button.
- The permit/types/domain payload: it is identical on desktop and phone and verifies on the backend (`AuthService.verify`). The signature never arrives on the phone, so this is delivery, not payload.

## 2. Definition of Done

1. On a phone in a normal browser (Safari/Chrome, not the MetaMask in-app browser), the wallet flow can connect *and* sign the EIP-712 permit, completing sign-in, using the option the user picks for MetaMask.
2. The mobile sign no longer depends on the MetaMask SDK connector (`@metamask/sdk`).
3. Desktop is unchanged in capability: extension users connect and sign the permit; users without an extension still connect and sign via WalletConnect QR.
4. The existing `WalletConnect` option keeps working (the owner's current successful path).
5. The MetaMask in-app browser (where the provider is injected) still connects and signs.
6. No contract change. No backend change.
7. Every deployment sets `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` to a real Reown project id; the `'duckwek-dev'` fallback (`lib/config.ts:5`) is never used in staging or production.
8. `tsc --noEmit`, `next build`, and lint do not get worse than the current baseline.

## 3. Feature Description

Make MetaMask reachable through WalletConnect on the phone, so the permit is signed over WalletConnect v2 (proven working) instead of the MetaMask SDK (broken on mobile). The recommended change is to drop the SDK-backed `metaMaskWallet` entry from the connector list and cover the same users with the entries that already exist:

- **Phone:** `walletConnectWallet` — MetaMask is offered inside the WalletConnect modal and deeplinks to the app. This is the path the owner already uses.
- **Desktop, extension installed:** `injectedWallet` — signs over `window.ethereum` (same behaviour that works today for the extension).
- **Desktop, no extension:** `walletConnectWallet` — the QR flow that works today.

Trade-off to accept: with `metaMaskWallet` removed, the desktop entry funded by an injected provider is labelled **"Browser Wallet"** (RainbowKit `injectedWallet`, `chunk-5XMUA6N6.js:9`), not "MetaMask". The wallet still signs correctly; only the label differs. If the MetaMask label must stay on desktop, the alternative is a custom WalletConnect-backed wallet entry that keeps the MetaMask name and icon on both platforms (§9 D1).

Unchanged: the session model, the permit payload, the backend verification, passkey/device wallets, and the WalletConnect option itself.

## 4. Impacted Files

| File | Change | Reuse check |
|---|---|---|
| `frontend/lib/wagmi.ts` | [MODIFY] remove `metaMaskWallet` from the import (`:4`) and from the connector list (`:19`); keep `walletConnectWallet` and `injectedWallet` | `walletConnectWallet` and `injectedWallet` already exist in the list and already cover phone and desktop; no new connector, no new file |
| deployment env (`NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`) | [VERIFY] staging and production set a real id | Read-only check; no code or schema change |

No contract change. No backend change. No new dependency.

## 5. Code Shape

Before (`frontend/lib/wagmi.ts:4,18-21`):

```ts
import { metaMaskWallet, rabbyWallet, okxWallet, walletConnectWallet, injectedWallet } from '@rainbow-me/rainbowkit/wallets'
...
const connectors = connectorsForWallets(
  [{ groupName: 'Your wallet', wallets: [metaMaskWallet, rabbyWallet, okxWallet, walletConnectWallet, injectedWallet] }],
  { appName: 'DuckWek', projectId: WC_PROJECT_ID },
)
```

After:

```ts
import { rabbyWallet, okxWallet, walletConnectWallet, injectedWallet } from '@rainbow-me/rainbowkit/wallets'
...
const connectors = connectorsForWallets(
  [{ groupName: 'Your wallet', wallets: [rabbyWallet, okxWallet, walletConnectWallet, injectedWallet] }],
  { appName: 'DuckWek', projectId: WC_PROJECT_ID },
)
```

Removed: the `metaMaskWallet` import and connector entry. Nothing else changes in this file.

Call flow (sign-in, phone): `signInWithWallet` → `fetchNonce` → `walletSigner.signTypedData` → `wagmiSignTypedData` → the WalletConnect connector relays `eth_signTypedData_v4` to MetaMask Mobile → `verifySignature`.

## 6. UI/UX Changes (Lo-Fi)

No new screen. The wallet modal list changes.

Phone, before:

```
Your wallet
+-------------------------------+
| [icon] MetaMask      >        |   <- MetaMask SDK, sign fails
| [icon] Rabby         >        |
| [icon] OKX           >        |
| [icon] WalletConnect >        |   <- works
| [icon] Browser Wallet>        |
+-------------------------------+
```

Phone, after:

```
Your wallet
+-------------------------------+
| [icon] Rabby         >        |
| [icon] OKX           >        |
| [icon] WalletConnect >        |   <- pick this for MetaMask
| [icon] Browser Wallet>        |
+-------------------------------+
```

Desktop with the MetaMask extension, after: the injected provider shows as **"Browser Wallet"** instead of "MetaMask" (capability unchanged). Desktop without an extension: WalletConnect QR as today. Copy is English.

## 7. Flowchart

```mermaid
flowchart TD
    A[Phone: open wallet modal] --> B[WalletConnect]
    B --> C[WalletConnect modal lists MetaMask]
    C --> D[Deeplink to MetaMask app, approve connect]
    D --> E[Sign in screen]
    E --> F[eth_signTypedData_v4 over WalletConnect]
    F --> G[MetaMask signs the permit]
    G --> H[POST verify, session token]
```

## 8. Verification Plan

| # | Test | Resolves |
|---|---|---|
| V1 | Real phone, normal browser (Safari/Chrome), MetaMask installed: open wallet modal, pick WalletConnect, choose MetaMask, connect, then Sign in — the permit appears in MetaMask and sign-in completes | DoD 1, 2 |
| V2 | Desktop with MetaMask extension: connect and sign the permit, unchanged | DoD 3 |
| V3 | Desktop without any extension: WalletConnect QR connects and signs | DoD 3 |
| V4 | Phone in the MetaMask in-app browser (injected provider): connect and sign | DoD 5 |
| V5 | The plain WalletConnect path still signs for a non-MetaMask wallet (e.g. Rabby mobile) | DoD 4 |
| V6 | Confirm staging and production builds expose a real `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` (no `duckwek-dev`); no project/origin error in the browser console | DoD 7 |
| V7 | `tsc --noEmit`, `next build`, lint count not higher than baseline | DoD 8 |

V1 is the acceptance test; the owner runs it on their phone.

## 9. Decisions for the owner

1. **D1 — Desktop label.** Approach A (this plan): remove `metaMaskWallet`; the injected entry shows "Browser Wallet". Approach B: keep a MetaMask-named, icon-branded entry that is WalletConnect-backed on every platform (more code, duplicates RainbowKit's wallet descriptor). Recommend **A** for a minimal, low-maintenance fix; choose **B** only if the "MetaMask" label on desktop matters for the demo.
2. **D2 — Mobile path.** Confirm that on the phone, WalletConnect is the intended way to reach MetaMask (it is the path the owner already uses successfully).
