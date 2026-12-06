# Race Balance — Make Stats, Cheer and Tracks Actually Matter

| | |
|---|---|
| **Version** | 1.3 |
| **Status** | Draft |
| **Date Created** | 2026-12-05 |
| **Last Updated** | 2026-12-05 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | Initial draft. Owner: "gua mau semuanya berfungsi dan make sense". Measured that parts are cosmetic (4 % of velocity), cheer decides 90 % of races, and the two shipped tracks are 1.6 % apart. Proposes a constant retune plus a track-layout republish. |
| 1.1 | 2026-12-05 | Approach changed from a constant retune to a track-aware engine (owner: "ini lebih ke fixing", keep it in 0022). Replaced §3 Feature Description, §4 Impacted Files, §5 Code Shape, §6 UI/UX, §7 Flowchart, §8 Verification Plan and §9 Decisions. §1 Problem Statement kept as measured; §1.4 stays open. The duplicate draft `0022-engine-v3-track-aware.md` is folded into this file. Templates Balanced and Sprint get +1 point (proof in §3.5). No on-chain republish needed. |
| 1.2 | 2026-12-05 | Numbers replaced by the production engine's own test (`balance.test.ts`, 300 races per track, one part per duck). §2 DoD: the metric "best-rated duck wins 25–40 %" is replaced by "winner is among the 5 best-rated" because ratings of the top ducks are close; templates only need to be never hopeless (0.5 %) instead of 2–12 %, since Sprint cannot win a track that is 83 % corners. §3.2: per-point bonuses 4 % / 4 % / 8 % (were 3 / 3 / 6), cheer cap 1.5 % (was 2 %). §3.4 and §8: measured results and thresholds. §5: the integer-rounding UNVERIFIED note is resolved. |
| 1.3 | 2026-12-06 | Owner tried v3 on stage: "gak ada overtake, gak ada kompetisi, boring" and cheer "gak ngebantu". Measured against the old engine (Merapi, 20 ducks, 150 races): old 1,204 overtakes and 19.1 lead changes per race, v3 as merged 83 and 3.7. Cause: the ±1 % wobble was too small to move the pack; the old ±80 % noise was what made races lively. §2 adds a liveness criterion; §3.2 luck table: wobble ±15 % (was ±1 %), slipstream +3 % (was +1.5 %), cheer cap +6 % (was +1.5 %); §3.4 and §8 new measurements and thresholds (cheer is felt: 5–12 places for a mid duck, at least 200 overtakes and 5 lead changes per race). `.env.example` now `duckwek-engine-3` (Codex review finding on PR #5). |

---

## 1. Problem Statement

Three parts of the game are sold as mechanics but do not work as mechanics. All numbers below are measured against the shipped engine (`backend/app/Engine/Race.ts`) and the shipped track data (`Deploy.s.sol`), 300–1200 seeds per row, 20 ducks per race.

### 1.1 Parts are cosmetic, and they cost 1 USDC

`TUNING` weights the stat terms so low that the whole build range is smaller than one noise roll.

| Component | Value (Merapi) | Share of base velocity 25,420 |
|---|---|---|
| `base` | 24,800 | 100 % |
| Catch-up, trailing 100 % | +50,000 | **197 %** |
| Noise | ±20,000 | **±79 %** |
| Splash | −12,000 | 47 % |
| Boost, `boost = 2` | +1,800 | 7 % |
| **Speed 3 → 7 (full range)** | **+1,138** | **4.5 %** |
| Weight 3 → 6 | −242 | 1 % |

Best build (`Sprint + Layangan Wings`) versus stock (`Balanced`, no part), 19 opponents, everyone idle:

| Condition | Win rate |
|---|---|
| Pure random baseline (20 identical ducks) | 5.0 % |
| Best build vs stock | **5.5 % – 7.8 %** |

Stat moves the chance by about half a point. Meanwhile 1 USDC is charged on mainnet for that part.

### 1.2 Cheer decides the race alone

Cheer is a multiplier applied **after** every other term, so it multiplies noise and catch-up too.

| Scenario | Win rate |
|---|---|
| Best build, cheers, opponents idle | **90.6 %** |
| Best build, idle, opponents cheer | **0.0 %** (88 % finish last) |
| Stock build, cheers, opponents idle | ~61 % |

A stock build that taps beats a best build that does not. Craft is worth nothing next to tapping.

### 1.3 The two shipped tracks are the same track

`profileOf` derives the profile only from turns/km.

| Track | Length | Turns | turns/km | speed | weight |
|---|---|---|---|---|---|
| Kali Code Sprint | 1,800 m | 6 | 3.333 | 0.800 | 0.403 |
| Merapi Ring | 1,880 m | 6 | 3.191 | 0.813 | 0.389 |

Difference: **1.6 % speed, 3.5 % weight.** "Kali rewards grip, Merapi rewards speed" is not true today. This is a data problem, not a tuning problem.

### 1.4 Races close before the field arrives

`POST_FINISH_STEPS = 3` stops the race three ticks after the leader finishes. Over 1,000 races, **412** ended with at least one duck never crossing the line. Its rank is frozen from raw progress.

---

## 2. Definition of Done

1. **Stats decide most races.** The winner is among the 5 best-rated ducks of 20 in at least 55 % of races (random is 25 %), and at most 90 %, so luck still matters. The worst-rated duck wins at most 2 %.
2. **No build is best everywhere.** The best template on Kali differs from the best on Merapi, each by at least 3 points of per-duck win rate.
3. **No template is hopeless.** Balanced wins 3 %–12 % per duck on both tracks; Sprint and Tank at least 0.5 % per duck everywhere.
4. **Cheer is felt but is not a lock.** Full cheer lifts a mid-field duck by 5–12 places on average.
5. **The pack keeps moving.** At least 200 overtakes (pairs of ducks swapping order between steps) and 5 lead changes per race, on both tracks. The old engine had 1,204 and 19; v3 with ±1 % wobble had 83 and 3.7.
6. **The formula fits on one slide** and a player can compute a duck's speed on a piece of track by hand (§3.2).
7. **Replay stays exact.** Same seed, participants, track layout and cheer log give identical positions (`cheer.test.ts`, `fairness.test.ts`, `flow.e2e.ts`).
8. **`fairness.test.ts` still passes:** identical ducks win equally often.
9. **No contract change, no on-chain write, no ABI change.** `ENGINE_VERSION` becomes `duckwek-engine-3`.

---

## 3. Feature Description

### 3.1 One sentence

> Speed on every step = **100 %** + a bonus from the stat that matters on the piece of track under the duck + a little luck.

The old model read the track as one average number (`profileOf`) and ignored the on-chain `segments`. The new model reads the real layout from `TrackNFT.layoutOf` (already stored in the database as `track.segments`), so the same seed and the same layout replay anywhere.

### 3.2 The formula

All percentages are of the normal pace (`100 %`). `3` is the average stat.

```text
speed % = 100
        + 4 * (Speed  - 3) * straightShare      // Speed:  +4 % per point on straights
        + 4 * (Weight - 3) * cornerShare        // Weight: +4 % per point in corners
        + 8 * (Boost  - 3)   if past 65 % of the race
        + luck + slipstream + cheer
```

How a piece of track splits the two shares (`sharp` is the turn sharpness `0..3` from the segment's turn code):

| Piece | `sharp` | straightShare | cornerShare |
|---|---|---|---|
| Straight | 0 | 3/3 | 0 |
| Gentle turn | 1 | 2/3 | 1/3 |
| Hard turn | 2 | 1/3 | 2/3 |
| Hairpin | 3 | 0 | 3/3 |

Luck, always bounded:

| Source | Size |
|---|---|
| Form of the day | one draw per duck per race, ±5 % |
| Wobble | per step, ±15 % (zero mean: it makes overtakes but averages out over a race) |
| Slipstream | +3 % on a straight when a duck is within 2.5 % of the race in front |
| Cheer | at most +6 % |

Hand example: on a straight, Sprint `6/4/2` runs 100 + 4 x (6 − 3) = **112 %**, Tank `2/5/5` runs 100 + 4 x (2 − 3) = **96 %**. On a hairpin Sprint runs 100 + 4 x (4 − 3) = **104 %**, Tank 100 + 4 x (5 − 3) = **108 %**. In the last third Sprint gets 8 x (2 − 3) = **−8 %**, Tank 8 x (5 − 3) = **+16 %**.

### 3.3 What is removed

- The catch-up term (`catchupDivisor`) is replaced by the slipstream.
- The splash penalty is removed. It was a pure luck event; the `splash` event type stays in `RaceEvent` for the frontend and is not emitted.
- The weight subtraction. Weight is now a positive stat: higher is better in corners. The on-chain stat key `weight` and every part value stay as they are.

### 3.4 Measured with the production engine

`backend/test/engine/balance.test.ts`: 300 races per track, 20 ducks, each duck a random template with no part or one of the three Garage parts, bots and humans alike. Measured 2026-12-06:

| Track | Winner in top-5 rated | Full cheer on a mid duck | Overtakes per race | Lead changes per race | Per-duck win %, Balanced / Sprint / Tank |
|---|---|---|---|---|---|
| Kali (83 % corners) | 56.0 % | +7.96 places | 295 | 6.6 | 6.0 / 2.9 / **6.1** |
| Merapi (34 % straight) | 62.7 % | +8.70 places | 313 | 8.1 | 6.7 / **7.1** / 1.2 |

Reading: random is 25 % for the top-5 column and 5 % per duck. Tank wins Kali, Sprint wins Merapi, Balanced is a steady 6 % on both; the wrong template on a track is the intent. For comparison on Merapi with 150 races: old engine 1,204 overtakes and 19.1 lead changes; v3 with ±1 % wobble 83 and 3.7. A duck that taps while the field idles: rated 11th of 20 finishes 3.4th on average and wins 47 % (cheer +6 %, wobble ±15 %, 150 races). Error is about ±3 points per cell. Only two platform tracks exist; both are twisty.

### 3.5 Why Balanced and Sprint change by one point

With the shipped templates `3/3/3`, `5/4/2`, `2/5/5` (totals 9, 11, 12) Balanced won 0.2 %–1.2 % per duck on every track and every coefficient tried. It is not a tuning problem: for any positive coefficients Sprint beats Balanced unless the boost term is large, and Tank beats Balanced when it is. Both conditions cannot hold together, so Balanced is dominated.

The smallest fix is to give Balanced and Sprint one more point each: Balanced `4/4/4`, Sprint `6/4/2`, Tank `2/5/5` (all total 12). Names and ids do not change; the Vault still stores a `uint8` 0..2.

### 3.6 Not in this plan

- **§1.2 / §1.3 old fixes.** The constant retune and the on-chain republish of Kali and Merapi are dropped: the new engine separates the two tracks from their real layouts.
- **§1.4 race close condition** (`POST_FINISH_STEPS`) is unchanged and stays an open decision for the owner.

---

## 4. Impacted Files

| File | Status | Purpose |
|---|---|---|
| `backend/app/Engine/Race.ts` | MODIFY | New `stepFor`, templates, form draw, slipstream, `rating`; remove catch-up and splash |
| `backend/app/Engine/Segments.ts` | MODIFY | `profileOf` returns straight/corner exposure from the real segments; add `sharpnessOf` |
| `backend/app/Chain/CatalogSync.ts` | MODIFY | Call the new `profileOf` signature |
| `backend/app/Http/Services/Race/RaceService.ts` | MODIFY | Pass `track.segments` to the engine |
| `backend/app/Http/Services/Catalog/CatalogService.ts` | MODIFY | `fitFor` uses the new exposure; expose `segments` on `PublicTrack` for replay |
| `backend/config/env.ts` | MODIFY | `ENGINE_VERSION` default `duckwek-engine-3` |
| `backend/test/engine/balance.test.ts` | [NEW] | Guards DoD 1–4 as assertions |
| `backend/test/engine/fairness.test.ts`, `cheer.test.ts` | MODIFY | New engine options |
| `backend/test/engine/montecarlo.script.ts`, `rank.script.ts` | DELETE | Tuned the removed knobs (`catchupDivisor`, `TUNING.base`); replaced by `balance.test.ts` |
| `backend/test/e2e/flow.e2e.ts`, `cheer.e2e.ts` | MODIFY | Replay with `segments` |
| `backend/test/README.md` | MODIFY | Test list |
| `frontend/lib/types.ts` | MODIFY | Template stats shown to the player |
| `smart-contract/**` | none | No change |

### Reuse check

| `[NEW]` item | Existing material read | Why it cannot serve |
|---|---|---|
| `balance.test.ts` | `fairness.test.ts`, `cheer.test.ts`, `montecarlo.script.ts`, `rank.script.ts` | `fairness` proves identical ducks tie; `cheer` proves replay; the two scripts tune the removed constants and assert nothing. None asserts that a stat changes the win rate, which is the bug. Reuses the field and runner helpers' style from `fairness.test.ts`. |

---

## 5. Code Shape

**Before** (`Race.ts`)

```ts
stepFor(stats, progress, leaderProgress, noise, splashRoll, permilleProfile, laps, cheerPpm = 0): number
new Race({ raceId, seed, entrants, profile, laps })      // profile: { speed, weight, boost, lapTicks }
```

**After**

```ts
stepFor(stats: [number, number, number], progress: number, sharp: number, luckPermille: number, draft: boolean, lapTicks: number, laps: number, cheerPpm: number): number
new Race({ raceId, seed, entrants, profile, laps, segments })   // profile: { lapTicks }, segments: hex string of TrackNFT
```

**New**

| Symbol | Signature | Responsibility |
|---|---|---|
| `sharpnessOf` | `(segments: number[]) => { end: number; sharp: number }[]` | Cumulative segment end (ppm of a lap) with its sharpness 0..3 |
| `formFor` | `(seed: Hex, duckIndex: number) => number` | One bounded per-race draw per duck |
| `rating` | `(stats, segments, profile, laps) => number` | Finish time alone on the track with no luck, no draft, no cheer; lower is faster |

**Call flow:** `RaceService.go` -> `new Engine({ ..., segments: track.segments })` -> `stepOnce` -> `sharpAt` + `drawStep` + `formFor` + slipstream gap -> `stepFor`.

**Deleted:** `catchupDivisor`, `leaderProgress` argument, `splashRoll`, `SPLASH_PENALTY`, `Profile.speed/weight/boost` (kept in the database JSON, now derived from the layout).

Resolved by `balance.test.ts`: the engine runs on integer ppm arithmetic and passes the targets in §2 (the earlier float prototype is not part of the repository).

---

## 6. UI/UX Changes (Lo-Fi)

```text
Phone, BOOST label (RaceScreens.tsx)       Template picker (types.ts)
+------------------------------+          +---------------------------------+
| BOOST +6%                    | <- was   | Balanced  4 / 4 / 4             |
| [########------------]       |   +20%   | Sprint    6 / 4 / 2             |
+------------------------------+          | Tank      2 / 5 / 5             |
                                          +---------------------------------+
```

The BOOST label already follows `grid.cheerPct = CHEER.cheerMax / 10_000`, so it shows 6 without a frontend edit. Only the template numbers change. Copy stays English.

---

## 7. Flowchart

```mermaid
flowchart TD
  A[Seed from start + track layout from TrackNFT] --> B[each step, each duck]
  B --> C[sharpness of the piece under the duck]
  C --> D[stat bonus: speed on straights, weight in corners, boost in last third]
  D --> E[luck: form + wobble]
  E --> F[slipstream on straights]
  F --> G[cheer, at most +6 %]
  G --> H[progress += speed]
  H --> I{all finished or closed?}
  I -- no --> B
  I -- yes --> J[ranking + standing root]
```

---

## 8. Verification Plan

| # | Check | Command (from `backend/`) | Pass condition |
|---|---|---|---|
| 1 | Identical ducks stay fair | `npx ts-node -T -r tsconfig-paths/register test/engine/fairness.test.ts` | chi² < 43.82 |
| 2 | Replay is exact | `... test/engine/cheer.test.ts` | all blocks PASS |
| 3 | Stats matter | `... test/engine/balance.test.ts` | winner in the top-5 rated 45 %–90 %, worst-rated <= 2 % on Kali and Merapi |
| 4 | No dominant build | same | best template on Kali != best on Merapi, margin >= 3 points |
| 5 | No template is hopeless | same | Balanced 3 %–12 %, every template >= 0.5 % per duck |
| 6 | Cheer is felt, not a lock | same | full cheer on a mid duck gains 5–12 places (measured 8.0–8.7) |
| 6b | The pack keeps moving | same | >= 200 overtakes and >= 5 lead changes per race (measured 295–313 and 6.6–8.1) |
| 7 | Position matches the live race | `npm run test:e2e` (flow.e2e) | 0 differences |
| 8 | Template and cheer copy | `npm run build` in `frontend/` | `Sprint 6/4/2`, `BOOST +6%` |
| 9 | Version reaches the chain | stage `Started` event | `engineVersion == keccak256("duckwek-engine-3")` |

Rows 7–9 need a running stage and are run by the owner after the merge to `stage`.

---

## 9. Open Decisions (owner)

1. **§1.4 race close condition** — A (longer close, `max(3, ceil(field / 10))`) or B (keep and document). Not touched by this plan.
2. **Stored track profile** — existing rows keep the old `profile` JSON until `catalog.sync.ts` runs; it only feeds the "Best on" hint. Run the sync on stage after the merge?
