# Podium Title Card Only When Minted

| | |
|---|---|
| **Version** | 1.1 |
| **Status** | Draft |
| **Date Created** | 2026-12-06 |
| **Last Updated** | 2026-12-06 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-06 | Initial draft. Owner reported the card repeats for a duck that already won. |
| 1.1 | 2026-12-06 | Owner: an "ALREADY EARNED" card is noise, remove it. §2 DoD, §3, §5 Code Shape, §6 UI/UX, §7 Flowchart and §8 Verification: the card is shown only when a title was minted in this race (or finalize failed); a repeat podium shows no card, and the card no longer appears while the result is unsettled. |

---

## 1. Problem Statement

The result screen shows "TITLE · SOULBOUND · MINTED, Added to <duck>'s profile" for every finish in the top 3. `DuckWekRace.finalize` mints a podium title only **once per place and wallet** (`achieved[player]` bitmask, `DuckWekRace.sol:203-210`). A duck that already won and wins again gets no new title, but the card still says MINTED. Confirmed by the owner: WekKing had won before and the card appeared again.

The label depends on `settled.ok` (the finalize transaction succeeded), not on whether a title was minted. The backend already knows: `settled.titles` lists only the titles minted in that race (`RaceService.ts`, from `relayer.achievements`).

## 2. Definition of Done

1. A podium finish that mints a new title shows the card with `MINTED`, "Added to <duck>'s profile" and the transaction link.
2. A podium finish for a place the wallet already holds shows **no title card**.
3. While the result is not settled there is no title card (it appears when the result settles, so a repeat winner never sees it flash).
4. A failed finalize on a podium finish shows the card with `FAILED`.
5. No backend, contract or ABI change.

## 3. Feature Description

`mintedNow` is true when `settled.titles` has an entry whose address equals the player's address (case-insensitive) and whose `rank` equals the player's rank. The card is rendered only when `mintedNow`, or when the result is settled and finalize failed. Every other case renders nothing.

## 4. Impacted Files

| File | Status | Purpose |
|---|---|---|
| `frontend/components/play/RaceScreens.tsx` | MODIFY | `Result` card states |

**Reuse check.** Read `RaceScreens.tsx`, `frontend/lib/types.ts` (`Settled.titles`), `RaceService.ts` (`race:settled` payload). `settled.titles` already carries the information, so no new field or event is needed.

## 5. Code Shape

**Before** (plan 1.0)

```tsx
{rank > 0 && rank <= 3 && ( <card> {!settled ? 'CHECKING…' : mintedNow ? 'MINTED' : settled.ok ? 'ALREADY EARNED' : 'FAILED'} … </card> )}
```

**After**

```tsx
const mintedNow = !!settled?.titles.some((title) => title.address.toLowerCase() === myAddress.toLowerCase() && title.rank === rank)
const titleFailed = !!settled && !settled.ok

{rank > 0 && rank <= 3 && (mintedNow || titleFailed) && ( <card> {mintedNow ? 'MINTED' : 'FAILED'} … </card> )}
```

New symbol: `titleFailed: boolean` inside `Result`, true when the result settled and finalize did not succeed. `mintedNow` is unchanged. Call flow: `race:settled` -> `settled.titles` -> `Result`. Deleted: the `CHECKING…` and `ALREADY EARNED` states.

## 6. UI/UX Changes (Lo-Fi)

```text
First #1                          Repeat #1
+-----------------------------+   +-----------------------------+
| TITLE · SOULBOUND · MINTED  |   |  (no card)                  |
| Added to WekKing's profile  |   |                             |
| 0xe348…635b                 |   |                             |
+-----------------------------+   +-----------------------------+
```

## 7. Flowchart

```mermaid
flowchart TD
  A[finish in top 3] --> B{settled?}
  B -- no --> C[no card]
  B -- yes --> D{settled.titles has this wallet and place?}
  D -- yes --> E[card: MINTED + link]
  D -- no --> F{finalize ok?}
  F -- yes --> G[no card]
  F -- no --> H[card: FAILED]
```

## 8. Verification Plan

| # | Check | Pass condition |
|---|---|---|
| 1 | `npx tsc --noEmit` in `frontend/` | exit 0 (run) |
| 2 | First podium finish of a wallet on stage | card says MINTED with a link |
| 3 | Same wallet wins the same place again on stage | no title card |
| 4 | Wallet that won before now finishes 2nd for the first time | card says MINTED (title is per place) |

Rows 2–4 need a running stage and are run by the owner after the merge.
