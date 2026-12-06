# Pitch Folder: Motion Deck (HTML) + Full Tutorial Video (Remotion, real engine)

| | |
|---|---|
| **Version** | 1.6 |
| **Status** | Approved by owner 2026-12-06 ("Pilih merapi. Dah approve. cepat!") |
| **Date Created** | 2026-12-06 |
| **Last Updated** | 2026-12-06 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-06 | Owner (2026-12-06): the Claude Slides deck (plan 0024) cannot be opened outside Claude and its motion is not visible; wants a **standalone folder** with an HTML motion deck and the tutorial video embedded, to present and showcase offline. Tutorial must be complete (pick a track, pick a part, …) and use the **current engine**. Plan 0024's 9-slide content is reused. |
| 1.1 | 2026-12-06 | Owner picked **Merapi Ring** for the tutorial: the host picks Merapi Ring in `CreateRoom` and the race runs on Merapi Ring's real layout. |
| 1.2 | 2026-12-06 | Verification record. `pitch/` written (index.html, fonts, media/tutorial.mp4 + poster, README); 10 slides checked by opening `pitch/index.html` from disk in Chromium (no console errors, video plays on slide 5). Tutorial `tutorial-16x9` rendered: 74.8 s, 1920×1080, −15.8 LUFS, true peak −2.8 dBTP, also at `docs/demo/launch/tutorial-16x9.mp4`. Race = real `Race.ts` on Merapi Ring (segments `0x0a45092a2b0d4c2c2c`, 2 laps, lapTicks 37 from `profileOf`), seed `keccak256("duckwek-tutorial-merapi-1")`, 24 ducks, scripted CHEER taps: done after 66 steps; QuackJr (Balanced + Turbo Tail) wins, GudegMax (Sprint + Layangan Wings) P2, shown as the engine returned it. Projector QR/link use `duckwek-stage.vercel.app` (render env `DW_APP_URL`). Noted, not changed: the app's Hatch/Garage copy still says "NFT" for the duck/part licence. |
| 1.3 | 2026-12-06 | Owner (2026-12-06): tutorial too long, make it reels length (~30 s); the room needs many ducks (20 or 50 people); the HTML deck showed no playable video. Changes: tutorial cut to ~32 s (host 3 s, player onboarding 9 s, lobby fills, race shown at 2.5× speed with an on-screen "2.5× speed" tag, result), rendered 16:9 and 9:16; room of **50 players** (host picks 50 ducks) joining live, so lobby, grid and race show 50 ducks; the race is still the real `Race.ts` on Merapi Ring with 50 entrants; the deck's video slide always shows a Play button and says so when `media/tutorial.mp4` is missing (the deck must be opened from the `pitch/` folder, not a single downloaded `index.html`). |
| 1.4 | 2026-12-06 | Verification record for v1.3: stage duck canvas fixed in the video layer (re-tick after ResizeObserver callbacks); 32.5 s cuts rendered 16:9 + 9:16 |
| 1.5 | 2026-12-06 | Owner request: Team slide uses the founder photo (embedded as base64 in `pitch/index.html`, no separate image file); honourable mention line removed for now |
| 1.6 | 2026-12-06 | Owner: fix the deck copy (event and organiser framing is wrong). `pitch/index.html` now follows plan 0024 v1.6. The tutorial video and its files are unchanged. |

## 1. Problem Statement
The deck lives only in Claude (Slides artifact); motion plays only in its Present mode; it cannot be opened offline. The existing gameplay video shows real UI but a **scripted** race (`video/src/race.ts` `makeRace`), not `backend/app/Engine/Race.ts`, and it skips the host side (create room, pick track) and the garage (parts).

## 2. Definition of Done
1. New top-level folder `pitch/` that opens by double-clicking `pitch/index.html` (no server, no network): 9 slides from plan 0024 §3.2, every slide animated on arrival, ←/→ or click to move, `F` for full screen, the tutorial video playing on its slide.
2. New Remotion composition `tutorial-16x9` in `video/`, rendered to `pitch/media/tutorial.mp4` (+ poster), also copied to `docs/demo/launch/tutorial-16x9.mp4`.
3. The race in the tutorial is computed by the real `Race.ts` (imported, not copied), with a fixed seed, the real Merapi Ring layout and the duck's real stats incl. the equipped part. Whatever the engine returns is shown; nothing is forced.
4. Owner reviews preview MP4 + the HTML deck before files are written to the repo.

## 3. Feature Description

### 3.1 Folder
```
pitch/
  index.html          motion deck (inline CSS/JS, no CDN)
  fonts/              Lilita One + Rubik woff2 (OFL; same files @fontsource ships in video/)
  media/tutorial.mp4  + tutorial-poster.jpg
  README.md           how to present (open index.html, F = full screen, ←/→)
```

### 3.2 Deck (HTML, motion)
Same 9 slides and copy as plan 0024 v1.5 (title, duck-derby problem, value, engine, business, go-to-market, competition, team, status + ask; staging URL `duckwek-stage.vercel.app`). A **10th slide "See it play"** right after the engine slide holds the tutorial video (plays with sound when the slide opens; click pauses). Motion: staged entrances, ducks swimming in on the cover, the engine slide's block-by-block hop, cards popping in; slide-to-slide transitions. Works in Chrome/Safari/Edge from `file://`.

### 3.3 Tutorial video (~90 s, 16:9; phone + projector, the v1.8 interactive style: camera zoom, finger, callouts, DuckWek-theme music)
All screens are the real frontend components with scripted data (as plan 0019 v1.5); wallet/payments are mocked, no network.
| Part | Screens (real components) | Caption |
|---|---|---|
| Host | `Home` → `CreateRoom`: name the room, **pick a track** (Kali Code Sprint / Merapi Ring), ducks, bots → pay **1 USDC** rental → `Hosted` (QR) → stage lobby | "Host: pick a track, rent it for 1 USDC" |
| Player joins | Splash → Connect → **Sign once** (gas on us) → `JoinTicket` **0.10 USDC** → `Hatch` | "Scan · sign once · join" |
| Parts | `Garage`: **pick a part** (Layangan Wings / Turbo Tail / Iron Bill), buy licence **1 USDC** → `MyDuck`: equip, stats change | "Pick a part: it changes your duck's stats" |
| Race | `Lobby` → `GridSlot` + stage grid → `RaceView` + stage race **from `Race.ts`** (1 block = 1 step) → CHEER taps → `PhotoFinish` → `Result` + stage podium | "Every block, every duck steps · tap CHEER" |
Label on screen: "Real engine · scripted taps and wallet". Copy rules apply.

### 3.4 Engine wiring
`video/` imports `backend/app/Engine/Race.ts` + `Segments.ts` through a webpack alias (like `@` → `../frontend`); `viem` (already a backend dependency) added to `video/` for `keccak256`. Inputs: fixed seed (hex constant), Merapi Ring `segments` + `profile` from the repo's track data (read at build time; if only on chain, read once from Monad via the owner's RPC on the device, never stored with a key), 24 entrants with template stats + the bought part, CHEER taps at fixed steps. One engine step per Monad block = 12 frames (0.4 s), as the captures. `backend/` is not modified.

## 4. Impacted Files
New: `pitch/**`, `video/src/scenes/Tutorial.tsx`, `video/src/real/engine.ts` (runs `Race.ts`), `video/src/real/HostApp.tsx`, mocks for garage/create-room data. Changed: `video/src/Root.tsx`, `video/remotion.config.ts` (alias), `video/package.json` (viem), `video/scripts/render-real.sh`, `video/README.md`, `README.md` (link to `pitch/`).

## 5. Verification Plan
Engine replay check: the tutorial's tick positions equal a direct `new Race(...).advanceTo(n)` run (script prints both). Stills contact sheet; copy lint; open `pitch/index.html` from disk in Chromium (screenshot each slide, video plays); `ebur128` on the tutorial audio; owner review.

## 6. Open Questions
None blocking. If Merapi Ring's `segments` cannot be found in the repo, it is read from chain on the device (owner's RPC) and only the segment hex is committed.


## 7. Verification Record (v1.4, 2026-12-06)

- Stage race ducks were missing because the stage canvas's ResizeObserver fires after `observe()` and resizes (clears) the canvas before paint; the app redraws on the next real frame, which never comes on video time. Fix in `video/src/real/clock.tsx` only: wrap `ResizeObserver` so every callback is followed by a tick at the current video time. `frontend/` untouched.
- Tutorial length 32.5 s (975 frames @ 30 fps), race shown at 2.4x with a "2.4x SPEED" tag.
- Room fills 1 -> 50 players; lobby, starting grid and race show 50 ducks.
- Real engine result (Merapi Ring, 50 players, seed not cherry-picked): WekGirl wins, GudegMax (the tutorial player) finishes P34.
- Outputs: `docs/demo/launch/tutorial-16x9.mp4`, `docs/demo/launch/tutorial-9x16.mp4`, `pitch/media/tutorial.mp4` (+ poster). Audio -15 LUFS area, tutorial.wav 32.5 s.
- `pitch/index.html` opened from disk (file://) in Chromium: video loads (32.5 s), plays, no console errors. The deck needs the whole `pitch/` folder; opening a lone `index.html` shows the "media missing" notice.
