# Pitch Deck (motion) + Engine Explained Simply

| | |
|---|---|
| **Version** | 1.6 |
| **Status** | Approved by owner 2026-12-06 ("Gak usah metrics… Ini kan mau nge pitch. Sertain domain yang staging dulu") |
| **Date Created** | 2026-12-06 |
| **Last Updated** | 2026-12-06 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-06 | Initial draft. Owner (2026-12-06): wants a pitch deck plus an explanation of the race engine that is **really easy** to understand (no list of many winning factors); slides must be in motion so they are engaging. |
| 1.1 | 2026-12-06 | Owner: 11 slides is too many ("banyak banget 11 slide?"). Cut to 6 (§3.2). Answers: last slide asks hosts to run a room; show `duckwek.xyz`; DuckWek look (DESIGN_SYSTEM.md). Open questions closed. |
| 1.2 | 2026-12-06 | Owner: the order is not a real pitch ("Pitch deck kok gitu susunannya?"). Restructured to Guy Kawasaki's 10-slide pitch (guykawasaki.com, "The Only 10 Slides You Need in Your Pitch"): title, problem, value proposition, underlying magic (= the engine), business model, go-to-market, competition, team, metrics, status/timeline/ask. |
| 1.3 | 2026-12-06 | Owner: wrong problem, DuckWek is about the **duck derby** ("wong ini soal derby duck kok"). Slides 2, 3 and 7 rewritten around rubber duck races (sources: Wikipedia "Rubber duck race"; Wisconsin DOA "Duck Race Raffle"; Chicago Ducky Derby FAQ). |
| 1.4 | 2026-12-06 | Owner: team is full-stack ("fullstack itu gua"); no metrics slide ("Metrics gak usah"). Deck is 9 slides. |
| 1.5 | 2026-12-06 | Owner: no metrics, nothing has run on mainnet yet; show the staging domain for now (`duckwek-stage.vercel.app`) so people can try it. Title and ask slides use the staging URL; slide 9 states contracts deployed on Monad mainnet (release 1.1) and the playable build on staging, no usage claims. |
| 1.6 | 2026-12-06 | Owner: the deck frames DuckWek as an event and organiser tool, which is wrong ("ini bukan game organizer"). DuckWek is a multiplayer game for people who enjoy multiplayer games, in the spirit of Grand Prix, played online; a link or a QR code is only another way to join. §3.2 outline rewritten: title, problem (adds Chicago Ducky Derby figures and the recovery caveat), value proposition, engine (the track is the third factor; no "anyone can replay" claim), business model (paid by whoever creates the race), slide 6 becomes "Who it's for" (the owner gave no go-to-market, so the host-first plan is removed, not replaced), competition (no event wording, no replay claim, the category footer is dropped) and the ask ("Race a duck"). |

## 1. Problem Statement
There is no deck for DuckWek. The engine (`backend/app/Engine/Race.ts`, plan 0022) is correct but explained in permille and formulas; nobody outside the code can follow it.

## 2. Definition of Done
1. A slide deck (Claude Slides artifact, 16:9) where every slide animates in (elements enter in order) and the engine slides are animated diagrams.
2. The engine is explained in **one rule + three things**, no formulas on screen.
3. Every fact on a slide comes from the repo or the chain (README, plans 0013/0014/0019/0022, contracts). No invented users, revenue or market numbers.
4. English copy (UI copy rule); copy bans apply (no bet, stake, jackpot, prize pool except "No prize pool", rare, epic, Buroq, Alpine, Duck NFT).
5. Owner reviews the deck before it is shared.

## 3. Feature Description

### 3.1 The engine, the easy way (source: `Race.ts`, verified 2026-12-06)
**One rule:** every Monad block, every duck takes one step.

**How big the step is — three things:**
| | On screen | What the code does |
|---|---|---|
| 1. Your duck's style | "Sprint flies on straights. Tank owns the corners and the finish." | Speed stat helps on straights, Weight in corners, Boost in the last third of the race. |
| 2. Luck from the chain | "Every block rolls fair dice. Nobody can rig them." | Per-step luck from `keccak256(seed, step, duck)`; small and evens out, so overtakes happen. |
| 3. Your cheer | "Tap CHEER. Your duck pushes up to +10 %." | Taps fill energy; energy adds up to +10 % pace, then fades. |

Small print on the same slide (one line, not a factor list): "Ducks far behind get a small push, so every race stays close." (catch-up, capped at +8 %).

**Why it is fair (one slide):** same chain seed + same taps = same race, anyone can replay it; the result is committed on-chain (results root + cheers root).

Animation: a lane of ducks; each block drops in from the top and every duck hops one step; then three cards light up one by one with the duck reacting (Sprint zooms on a straight, Tank grips a corner, a CHEER tap pushes a duck ahead).

### 3.2 Deck outline (9 slides, Kawasaki order without the metrics slide)
1. **Title** — DuckWek: a multiplayer duck racing game, Grand Prix style, on Monad. Try it: duckwek-stage.vercel.app.
2. **Problem** — the duck derby: people love it (Chicago's Ducky Derby puts about 90,000 ducks in the river at $10 each with an SUV for first place in 2026; the biggest races release up to 250,000), but it needs a river, thousands of plastic ducks and volunteers to fish them out (there is no guarantee every duck is recovered); you buy a number and just watch, you cannot do anything for your duck; legally it is a raffle or lottery in places (Wisconsin, Germany, a Tennessee court ruling); and it happens once a year, in one city.
3. **Value proposition** — DuckWek is the derby you can play: no river, no plastic, every player gets a duck. Open a link or scan a QR code, sign once, gas on us, race in about a minute. You cheer to push your duck. No prize pool: the podium earns soulbound titles, so it is a game, not a raffle.
4. **Underlying magic (the engine)** — one rule: 1 block = 1 step (animated) + three things: your duck and the track (Sprint on straights, Tank in corners and the finish) · luck from the chain (the seed is fixed on-chain before the race starts) · cheer (up to +10 %). The seed and result are recorded on-chain.
5. **Business model** — ticket 0.10 USDC per player · track rental 1 USDC (paid by whoever creates the race) · parts licence 1 USDC · circuit marketplace next. USDC only, no prize pool, titles soulbound.
6. **Who it's for** — people who enjoy multiplayer games and know Grand Prix racing; a link or a QR code puts a friend in the race; every race is a live demo for the next player. (No go-to-market claim: the owner has not given one.)
7. **Competition** — vs the classic duck derby: river + plastic + volunteers → online, on your phone · buy a number and watch → pick a build, cheer, and your duck responds · raffle with prizes → titles, no prize pool · once a year, one city → any time, anywhere · trust the organiser → seed and result recorded on-chain.
8. **Team** — Luqman, solo founder, full-stack engineer.
9. **Status, timeline, ask** — contracts deployed and verified on Monad mainnet (release 1.1) · playable now on staging: duckwek-stage.vercel.app · honourable mention Monad Blitz Jogja Vol. 2 · next: mainnet rooms, circuit marketplace, stackable parts · **Ask: race a duck** — "Pick a build, cheer it on, beat your friends".

### 3.3 Look
DuckWek design language (DESIGN_SYSTEM.md: Monad purple, duck yellow, thick black strokes, Lilita One / Rubik), the expressive duck from the story video, real UI screenshots from `video/public/real` captures.

## 4. Impacted Files
New Claude Slides artifact (outside the repo). Optional export of the deck into `docs/pitch/` after approval.

## 5. Verification Plan
Copy lint; each fact traced to a source line; engine slide wording checked against `Race.ts`; owner review.

## 6. Open Questions
None (closed in v1.1).
