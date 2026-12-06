# Podium Title Card Only When Minted

| | |
|---|---|
| **Version** | 1.0 |
| **Status** | Draft |
| **Date Created** | 2026-12-06 |
| **Last Updated** | 2026-12-06 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-06 | Initial draft. Owner reported the card repeats for a duck that already won. |

---

## 1. Problem Statement

The result screen shows "TITLE · SOULBOUND · MINTED, Added to <duck>'s profile" for every finish in the top 3. `DuckWekRace.finalize` mints a podium title only **once per place and wallet** (`achieved[player]` bitmask, `DuckWekRace.sol:203-210`). A duck that already won and wins again gets no new title, but the card still says MINTED. Confirmed by the owner: WekKing had won before and the card appeared again.

The label depends on `settled.ok` (the finalize transaction succeeded), not on whether a title was minted. The backend already knows: `settled.titles` lists only the titles minted in that race (`RaceService.ts`, from `relayer.achievements`).

## 2. Definition of Done

1. A podium finish that mints a new title shows `MINTED` and "Added to <duck>'s profile" with the transaction link.
2. A podium finish for a place the wallet already holds shows `ALREADY EARNED` and "<duck> already holds the #N title", with no transaction link.
3. While the result is not settled yet the card says `CHECKING…`, not `MINTING…`, because the outcome is not known.
4. A failed finalize still shows `FAILED`.
5. No backend, contract or ABI change.

## 3. Feature Description

`mintedNow` is true when `settled.titles` has an entry whose address equals the player's address (case-insensitive) and whose `rank` equals the player's rank. The card text and the link follow `mintedNow`.

## 4. Impacted Files

| File | Status | Purpose |
|---|---|---|
| `frontend/components/play/RaceScreens.tsx` | MODIFY | `Result` card states |

**Reuse check.** Read `RaceScreens.tsx`, `frontend/lib/types.ts` (`Settled.titles`), `RaceService.ts` (`race:settled` payload). `settled.titles` already carries the information, so no new field or event is needed.

## 5. Code Shape

**Before**

```tsx
{settled?.ok ? 'MINTED' : settled ? 'FAILED' : 'MINTING…'}
<div>Added to {duckName}’s profile</div>
{settled?.tx && <a …/>}
```

**After**

```tsx
const mintedNow = !!settled?.titles.some((title) => title.address.toLowerCase() === myAddress.toLowerCase() && title.rank === rank)

{!settled ? 'CHECKING…' : mintedNow ? 'MINTED' : settled.ok ? 'ALREADY EARNED' : 'FAILED'}
<div>{mintedNow ? `Added to ${duckName}’s profile` : settled?.ok ? `${duckName} already holds the #${rank} title` : settled ? 'The title could not be minted' : 'Checking your profile'}</div>
{mintedNow && settled?.tx && <a …/>}
```

New symbol: `mintedNow: boolean` inside `Result`, true when this race minted this wallet's title for this place. Call flow: `race:settled` -> `settled.titles` -> `Result`. Deleted: none.

## 6. UI/UX Changes (Lo-Fi)

```text
First #1                          Repeat #1
+-----------------------------+   +-----------------------------------+
| TITLE · SOULBOUND · MINTED  |   | TITLE · SOULBOUND · ALREADY EARNED|
| Added to WekKing's profile  |   | WekKing already holds the #1 title|
| 0xe348…635b                 |   |                                   |
+-----------------------------+   +-----------------------------------+
```

## 7. Flowchart

```mermaid
flowchart TD
  A[finish in top 3] --> B{settled?}
  B -- no --> C[CHECKING…]
  B -- yes --> D{settled.titles has this wallet and place?}
  D -- yes --> E[MINTED + link]
  D -- no --> F{finalize ok?}
  F -- yes --> G[ALREADY EARNED]
  F -- no --> H[FAILED]
```

## 8. Verification Plan

| # | Check | Pass condition |
|---|---|---|
| 1 | `npx tsc --noEmit` in `frontend/` | exit 0 (run) |
| 2 | First podium finish of a wallet on stage | card says MINTED with a link |
| 3 | Same wallet wins the same place again on stage | card says ALREADY EARNED, no link |
| 4 | Wallet that won before now finishes 2nd for the first time | MINTED (title is per place) |

Rows 2–4 need a running stage and are run by the owner after the merge.
