# Launch Videos — Teaser, Launch, Gameplay (Remotion)

| | |
|---|---|
| **Version** | 1.10 |
| **Status** | Approved by owner 2026-12-01 (v1.9: "Mana video nya? … lebih ke soon … buat di X sama reels"; v1.8: "BUAT AJA!"; v1.7: "Coba buat"; v1.0–1.6: "approve ya") |
| **Date Created** | 2026-11-29 |
| **Last Updated** | 2026-12-01 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-11-29 | Initial draft. Owner choices (2026-11-29): Remotion; gameplay is full motion (no screen capture); 9:16 + 16:9; sound from the app's own engine; release today. |
| 1.1 | 2026-11-29 | Owner answers: Q1 label "Gameplay animation" OK; Q2 URL `duckwek.xyz`; Q4 teaser says "Today". Q3 answered "install inside": Remotion is a self-contained project in `video/` with its own `package.json` / lockfile / `node_modules` (not shared with `frontend/`), run with local `npx remotion`. Headcount for the Free License still to confirm. |
| 1.2 | 2026-11-29 | Q3 closed: owner is a solo founder, so the Remotion Free License applies (individuals and teams ≤ 3, commercial use allowed). No open questions left. |
| 1.3 | 2026-11-29 | Verification record. Six files rendered (Remotion 4.0.530, pre-installed Chromium): teaser 14.0 s (2.1–2.3 MB), launch 36.0 s (6.0 MB), gameplay 52.0 s (5.9–6.5 MB), 1080×1920 / 1920×1080, 30 fps, H.264 + AAC 48 kHz. Owner approved the stills ("render"). Copy lint clean. §3.4/§8 item 3 deviation: −14 LUFS is not reachable without clipping because the SFX are transient (peak-to-loudness ≈ 26 dB); the mix is raised 22 dB and peak-limited instead: −17.4 / −18.0 / −18.2 LUFS, true peak −2.3 / −1.5 / −1.4 dBTP (`video/scripts/mux-audio.sh`). AGENTS.md §2.5 added for `video/`. |
| 1.4 | 2026-11-29 | Owner: the gameplay video is not 1:1 with the app. Decision (owner, 2026-11-29): **gameplay is re-made from a real recording of the app** on staging (testnet), not drawn. New §3.5. The "GAMEPLAY ANIMATION" label is dropped for the recorded cut. Owner condition: **the staging URL must never be visible** (masked in every frame). Teaser and launch stay as rendered. |
| 1.5 | 2026-11-29 | Owner (2026-11-29, "Yaudah tinggal dipake toh?"): no staging recording and no domain access. §3.5 replaced: the gameplay video renders the **real frontend components** (`frontend/components/play/*`, `components/stage/*`, `app/stage/[code]/ui.tsx`) imported through a webpack alias; only the data layer is mocked (`useSession`, `useRoomLive`, socket, `sound`, `next/navigation`). Canvas layers driven by `requestAnimationFrame` are driven by the Remotion frame instead (drawing code unchanged). `frontend/` is not modified. Label "GAMEPLAY ANIMATION" stays (UI real, data scripted). |
| 1.6 | 2026-11-29 | Verification record (v1.5). `phone-app` (390×844 @2×) and `stage-app` (1920×1080) render the real components to `video/public/real/{phone,stage}.mp4` with `--concurrency=1` (`video/scripts/render-real.sh`); `gameplay-9x16` / `gameplay-16x9` (`video/src/scenes/GameplayReal.tsx`) lay them out with step captions, tap markers and the URL. Frames checked: splash, connect, sign-in sheet, join ticket, hatch, lobby, grid slot + countdown, race (follow cam, minimap, CHEER), photo finish, result on the phone; lobby (QR reads `duckwek.xyz/join/WEK-7Q2`), starting grid, track race, photo finish, podium on the projector. No staging host, no testnet text, no network. SFX cues retimed to the new timeline (`video/scripts/cues.mjs`). Noted, not changed (frontend out of scope): Hatch copy says the duck “hatches into an NFT”, which conflicts with the no-Duck-NFT decision. |
| 1.7 | 2026-11-30 | Owner (2026-11-30): the teaser sound with only game SFX is boring; wants a sound mix made for the teaser. New §3.6: an original synthesized trailer score for the teaser (no samples, no third-party audio), on the 120 BPM grid of the existing cuts. Launch and gameplay audio unchanged. |
| 1.8 | 2026-12-01 | Owner (2026-12-01): the gameplay demo must be more interactive and its SFX replaced. New §3.7: camera moves, a visible finger, callouts and race hits on top of the real-component captures (captures unchanged); an original score + designed SFX replacing the game SFX for the gameplay video. Teaser score (§3.6) preview sent, waiting for owner OK before it is muxed into `docs/demo/launch/`. |
| 1.9 | 2026-12-01 | Owner (2026-12-01): make the teaser explain **what DuckWek is**; drop "Today" (there is a Monad After Blitz event, and mainnet launch waits until later this week); also write the post caption. New §3.8 replaces the teaser storyboard of §3.3: 20 s explainer, no launch date, no "Live on Monad mainnet" claim. §3.6 score re-timed to the new cuts. Gameplay v1.8 preview stays on hold (not written to `docs/demo/launch/`). |
| 1.10 | 2026-12-01 | Verification record (v1.9). Teaser v2 rendered and posted by the owner ("Sip sudah ku post"): `docs/demo/launch/teaser-{9x16,16x9}.mp4`, 20.0 s, −15.7 LUFS, true peak −1.6 dBTP; no "Today", no domain, no mainnet-live claim (checked in source and frames). Captions used are English only (owner); final text chosen and posted by the owner. Gameplay v1.8 source (camera, finger, callouts, own score) is in `video/` but `docs/demo/launch/gameplay-*.mp4` are still the v1.5 cut until the owner approves the v1.8 preview. Note: `launch-*.mp4` still say "Live on Monad mainnet"; not to be posted until mainnet is live. |

---

## 1. Problem Statement

Release 1.1 is live on Monad mainnet (deployed 2026-11-29, README "Mainnet — chain 143"). There is no launch material for it: the only videos are the 24 Oct demo cuts (`docs/demo/`), which show the old UI and the hackathon flow. The owner wants three videos released today: a teaser, a launch video and a gameplay video.

## 2. Definition of Done

1. Six files in `docs/demo/launch/`: `teaser-9x16.mp4`, `teaser-16x9.mp4`, `launch-9x16.mp4`, `launch-16x9.mp4`, `gameplay-9x16.mp4`, `gameplay-16x9.mp4`; plus a poster PNG per video (9:16).
2. 1080×1920 and 1920×1080, 30 fps, H.264 (`yuv420p`), AAC 48 kHz, ≤ 50 MB each. Durations: teaser 12–15 s, launch 30–40 s, gameplay 45–60 s.
3. The first second already shows a duck or the hook line (no logo-only intro).
4. Captions carry the story with sound off; every line readable on a phone (≥ 48 px at 1080 wide).
5. Only live 1.1 facts (§3.1). Nothing from Draft plans is shown as live (Market / creator parts / resale / circuit editor are `0015`, Draft).
6. Gameplay is full motion, so it carries a small persistent label **"Gameplay animation"** (Q1) and never shows a fake wallet address or tx hash.
7. Copy lint passes: no "bet", "stake", "jackpot", "prize pool" (except "No prize pool"), "win money", "rare", "epic", "Buroq", "Alpine", "Duck NFT".
8. Sound is rendered offline from `frontend/lib/sound.ts` recipes (as `docs/demo` did): no external music.
9. Source lives in `video/` (Remotion project) and re-renders with one command per composition.
10. The owner watches all six and approves before posting.

## 3. Feature Description

### 3.1 Facts allowed on screen (source: README, plans 0013/0014, live landing)

- Live room-wide duck racing on Monad mainnet. One Monad block = one race step for every duck.
- Scan the QR, sign once, gas on us (players never hold MON). Ticket 0.10 USDC. Host rents a track for 1 USDC. Up to 200 slots.
- USDC only. No prize pool; nothing flows from losers to winners. Podium earns soulbound titles that cannot be bought.
- Tracks: Kali Code Sprint, Merapi Ring. Parts (1 USDC license): Layangan Wings, Turbo Tail, Iron Bill.
- Replayable from on-chain inputs. Contracts verified (Sourcify, exact match).
- URL: `duckwek.xyz` (owner, Q2).

### 3.2 Visual system

DESIGN_SYSTEM tokens and fonts (Lilita One, Rubik, JetBrains Mono); sticker look (black outlines, hard shadows), no gradients. Ducks from `components/duck/DuckSvg.tsx` (copied into `video/src/` — the frontend is not imported, to keep the Next build untouched). Track paths: Kali from `TrackGeometry.ts`, Merapi from `docs/design/v1.1/nft-circuit.dc.html`. Landing scenes follow `docs/design/v1.1/landing-*.dc.html`; stage grid follows `stage-motogp-grid.dc.html`.

### 3.3 Storyboards (times for 16:9; 9:16 uses the same beats re-laid vertically)

**Teaser (14 s)** — "Something is hatching on Monad."
| t | Beat | Sound |
|---|---|---|
| 0.0–3.0 | Black → one egg drops on a purple lane, wobbles | beep ×2 |
| 3.0–6.0 | Crack (DESIGN egg path), a duck pops, quack, 200 ducks fill the frame behind it | quack, shuffle |
| 6.0–10.0 | "Every block, every duck, one step." word by word, block counter ticks | tap per word |
| 10.0–14.0 | DUCKWEK logo + "Live on Monad mainnet" + "Today" + duckwek.xyz | sting |

**Launch (36 s)**
| t | Beat |
|---|---|
| 0–4 | Hook line over the hero lane (landing hero) |
| 4–10 | Scan → Sign once → Race (three cards, egg hatch from the landing) · "Gas on us" |
| 10–15 | "1 block = 1 step": blocks slide in, every duck steps |
| 15–22 | Stage: MotoGP grid flyover → GO → pack on Merapi Ring, CHEER bursts |
| 22–26 | Photo finish, podium, soulbound title |
| 26–31 | Parts: Layangan Wings, Turbo Tail, Iron Bill · "1 USDC license" · Host: "Rent a track, 1 USDC" |
| 31–36 | "USDC only · No prize pool · Live on Monad mainnet" + URL + "Play now" |

**Gameplay (52 s, label "Gameplay animation")** — phone and stage side by side in 16:9; phone full screen with stage picture-in-picture in 9:16.
| t | Beat |
|---|---|
| 0–6 | Phone: scan QR on the stage → connect → one signature sheet ("no gas, no MON") |
| 6–12 | Join room 0.10 USDC → egg → duck look (template, color) |
| 12–18 | Countdown: phone "Your grid slot P5 · Row 2", stage grid flyover |
| 18–36 | Race on Kali Code Sprint: lap counter, block step counter, top 5, player taps CHEER (boost glow, cheer SFX), rank climbs |
| 36–44 | Photo finish (slow-mo) → podium |
| 44–52 | Phone result: rank, soulbound title, "Play again" + URL |

Race motion is a deterministic script (fixed seed in `video/src/race.ts`), not the real engine; it only has to look like a race and stay consistent between phone and stage in the same video.

### 3.4 Sound
`video/scripts/render-sfx.mjs` ports the `tone`/`noise`/`quack`/music recipes from `sound.ts` to `OfflineAudioContext` in headless Chromium (pre-installed) and writes `video/public/sfx/*.wav` and the lobby/race loops. Compositions place them with `<Audio>`/`<Sequence>`. Master −14 LUFS target (measured with ffmpeg `loudnorm` print).

### 3.5 Gameplay from the real frontend components (v1.5, replaces the v1.4 recording)

- `video/remotion.config.ts` aliases `@/` to `../frontend/` and maps the data modules to mocks in `video/src/mocks/`: `@/contexts/SessionContext`, `@/lib/useRoomLive`, `@/lib/sound`, `@/http/**`, `next/navigation`.
- The mocks return a scripted state per frame (wallet, room, grid, ticks, result) from `video/src/gameplayScript.ts`; the screens themselves are the app's own components, unmodified.
- Canvas layers that animate with `requestAnimationFrame` (stage race layer, grid flyover) are rendered from the Remotion frame; the drawing functions are reused as they are.
- No staging, no network, no staging URL anywhere. The label "GAMEPLAY ANIMATION" stays.

### 3.6 Teaser score (v1.7)
Only `teaser-9x16` / `teaser-16x9` change; the picture is not touched. The score is synthesized in the same
`OfflineAudioContext` renderer (oscillators, filtered noise, envelopes, a generated reverb impulse): original, no
samples, no third-party music, so there is nothing to license. The game's own SFX stay as accents on top, quieter.

The four cuts already fall on a **120 BPM** grid (1 beat = 15 frames): egg 0–90 (6 beats), hatch 90–180 (6), lines
180–300 (8), TODAY 300–420 (8).

| Time | Picture | Sound |
|---|---|---|
| 0.0–3.0 s | Egg, wobble from 1.3 s | Low sub drone + filtered noise riser climbing for 3 s; heartbeat kick on beats 1–4, doubling on 5–6; reversed-cymbal swell into 3.0 s; game beeps kept as ticks |
| 3.0 s | Hatch | **Drop**: sub boom (sine 110→40 Hz pitch dive) + noise burst + short reverb tail; the duck quack pitched and gated as the hook ("wek!") |
| 3.0–6.0 s | Hatch / reveal | Groove: four-on-the-floor kick, offbeat hats, clap on 2 and 4, a square-wave bass line (Monad-purple mood, minor key, A minor) and a 4-note chopped-quack melody |
| 6.0–10.0 s | Feature lines | Same groove with the arp opening (low-pass sweep up); a whoosh on each line entry (the existing taps); 2-beat build at 9.0 s (snare roll + riser) |
| 9.75 s | — | Half-beat of silence (tape-stop on the bass) before the hit |
| 10.0 s | **TODAY** | Big impact: braam chord (detuned saws, A minor) + sub boom + cymbal crash; coin + sparkle kept on top |
| 10.0–14.0 s | TODAY / URL | Braam rings out under a slow filter close; last quack at 12.5 s; clean fade to silence by 14.0 s |

Mix: score as the bed, SFX −6 dB under it; same master chain as §3.4 (`volume` + `alimiter`), target true peak
≤ −1.0 dBTP and about −14 to −16 LUFS (louder than v1.3 is possible here because the score is sustained, not
transient). Files: `video/scripts/score-teaser.mjs` (new, the score), `video/scripts/render-sfx.mjs` (mix it into
`public/audio/teaser.wav`), `video/scripts/cues.mjs` (teaser cues: SFX levels). Re-mux only, with `-c:v copy`
(the teaser picture is not re-rendered).

Verification: listen check by the owner on a 14 s WAV preview first, then mux both teasers; `ebur128` loudness and
true-peak numbers recorded in the changelog.

### 3.7 Gameplay: interactive cut + new sound (v1.8)
The two real captures (`public/real/phone.mp4`, `stage.mp4`) are not re-rendered; everything below is a layer in
`GameplayReal.tsx`. "Interactive" here means the viewer is led through each tap and moment instead of watching two
static screens side by side.

**Picture**
1. **Virtual camera.** The layout is no longer fixed. A camera (scale + translate, eased, motion blur on fast moves)
   follows the action: zooms into the phone on every tap (about 1.6× on the button), pulls back between steps,
   goes **full-screen projector** for the starting grid (18–23 s) and the race highlights, and swaps the phone to
   picture-in-picture while the projector is big. On 9:16 the same moves are re-framed vertically.
2. **Finger.** A visible hand cursor travels to each tap point (eased path), presses (squash + ripple + small screen
   bump). Taps already in the script: Connect, Sign, Join, Keep duck, CHEER ×8.
3. **Callouts.** Arrows + short labels pinned to real UI elements at the moment they matter: "No gas · no MON" on the
   sign sheet, "0.10 USDC" on Join, "Your duck" on the hatch, "P5 · that is you" on the grid, "Your position" on the
   race rank, "Title · soulbound" on the result. English, copy rules apply.
4. **Race hits.** On each CHEER: screen shake (few px), "+BOOST" pop from the button, the phone and projector flash
   together. On leader changes: a banner sweep "GudegMax takes P1". Countdown 5-4-3-2-1 shown big over both screens.
5. **Step captions** keep the current text but enter with a kinetic pop and a progress bar along the bottom.
6. Length stays 52 s; captures play at 1× (no speed ramps, so the app timing stays honest).

**Sound** — game SFX removed from this video; replaced with original synthesized sound (same renderer as §3.6,
no samples, nothing to license). The whole timeline is on a 120 BPM grid (hatch 11 s, lobby 15 s, countdown 18 s,
race 23 s, photo 39 s, result 42 s all fall on beats).

| Time | Score | Designed SFX |
|---|---|---|
| 0–15 s onboarding | Light groove: soft kick, shaker, warm bass, plucked chords (C major) | Tap = soft "pop" click; sign = whoosh + 3-note chime; paid = bright coin chime with shimmer; hatch at 11 s = shell crack + low boom + "wek" |
| 15–18 s lobby | Groove thins to pads + ticking hat | Name chips joining = small bubble pops |
| 18–23 s countdown | Rising tension: pulse doubling each second, riser, braam stab on each number | Number hits on 5-4-3-2-1; GO = impact + crash |
| 23–39 s race | Full energy: driving kick, offbeat bass, arp, chopped-quack hook (A minor) | CHEER = whoosh + pitched "wek" + bass drop; leader change = swoosh sting; final 2 s = riser |
| 39 s photo | Hard stop + reverse swell | Camera shutter + freeze "thump" |
| 42–52 s result | Victory stab chord, then a bright outro groove, fade by 52 s | Title reveal = sparkle + braam; soft crowd bed |

Mix target: about −14 to −16 LUFS, true peak ≤ −1.0 dBTP (measured with `ebur128`), as §3.6.
Files: `video/src/scenes/GameplayReal.tsx` (camera, finger, callouts, hits), `video/src/real/camera.ts` (new,
keyframes), `video/scripts/score-gameplay.mjs` (new), `video/scripts/cues.mjs` (gameplay: score + new SFX names),
`video/scripts/render-sfx.mjs` (new SFX recipes). `frontend/` untouched.
Verification: contact sheet of stills for both ratios + a preview MP4 to the owner before anything is written to
`docs/demo/launch/`.

### 3.8 Teaser v2: what DuckWek is (v1.9, replaces the §3.3 teaser storyboard)
Length 20 s (40 beats at 120 BPM, 1 beat = 15 frames), 9:16 and 16:9. No date, no "Today", no mainnet-live claim
(owner: launch decision waits). Closing line: **"Coming soon on Monad"**. Facts only from §3.1.

| t | Beat (picture) | On-screen text | Score (§3.6 kit, re-timed) |
|---|---|---|---|
| 0–3 s | Egg drops on a purple lane, wobbles (current egg beat) | "Something is hatching on Monad" | drone, riser, heartbeat |
| 3–6 s | Crack, duck pops; pull back: a projector screen full of ducks, a room of phones in front | "DuckWek" · "Live duck racing for the whole room" | **drop**, "wek" hook |
| 6–10 s | Three cards pop in with a finger tap each (QR on the projector → sign sheet → duck) | "Scan the QR" · "Sign once" · "Gas on us · no MON" | groove, whoosh per card |
| 10–14 s | Block counter ticks, every duck on the lane steps with each block | "1 Monad block = 1 step for every duck" | groove + arp opens |
| 14–17 s | Phone CHEER button pressed, duck surges, photo finish, soulbound title badge | "Tap CHEER" · "Win soulbound titles" · "No prize pool · USDC only" | build, snare roll, half-beat stop |
| 17–20 s | DUCKWEK logo | "Coming soon" · "On Monad" (no domain: owner 2026-12-01 "Jangan mention domain dulu kan coming soon") | big hit (braam + boom), ring-out |

Picture reuses the current teaser pieces (egg, crack, duck, lane, logo) plus the launch video's drawn cards and lane;
no new drawn UI. The "TODAY" and "LIVE ON MONAD MAINNET" elements are removed. Copy rules apply (no bet, stake,
jackpot, prize pool except "No prize pool", rare, epic, Buroq, Alpine, Duck NFT).

**Caption** (owner picks one; delivered as text, not in the video):
- X / LinkedIn (EN): "Something is hatching on Monad 🥚 DuckWek is live duck racing for the whole room: scan the QR,
  sign once, gas on us. Every Monad block moves every duck one step. Tap CHEER, win soulbound titles. No prize pool,
  USDC only. Coming soon."
- Instagram / TikTok (ID): "Ada yang mau menetas di Monad 🥚 DuckWek: balapan bebek bareng satu ruangan. Scan QR,
  sign sekali, gas kami yang bayar. Tiap block Monad, semua bebek maju satu langkah. Tap CHEER, menangkan soulbound
  title. Tanpa prize pool, cuma USDC. Segera hadir. #Monad #DuckWek"

Files: `video/src/scenes/Teaser.tsx`, `video/src/Root.tsx` (600 frames), `video/scripts/score-teaser.mjs`,
`video/scripts/cues.mjs` (teaser SFX accents). Verification: stills contact sheet + preview MP4 to the owner first.

## 4. Impacted Files

| Path | Change |
|---|---|
| `video/` | [NEW] self-contained Remotion project (own `package.json`, lockfile and `node_modules`; nothing added to `frontend/` or the root): `package.json`, `remotion.config.ts`, `src/Root.tsx` (6 compositions), `src/scenes/*`, `src/duck.tsx`, `src/tracks.ts`, `src/race.ts`, `src/theme.ts`, `scripts/render-sfx.mjs`, `scripts/render-all.sh`. Reuse check: the 24 Oct demo was built with ad-hoc Playwright + ffmpeg scripts that were not kept in the repo; nothing to extend. |
| `docs/demo/launch/*` | [NEW] six MP4 + three posters |
| `video/src/scenes/GameplayReal.tsx`, `video/src/mocks/*`, `video/src/gameplayScript.ts`, `video/remotion.config.ts` | [NEW]/MODIFY (v1.5) gameplay from the real frontend components with mocked data |
| `docs/demo/README.md` | MODIFY: add the launch set, storyboards, "Gameplay animation" note |
| `README.md` | MODIFY: link the launch video |
| `AGENTS.md` §2 | MODIFY: add `video/` to Directory Boundaries (production video source only; renders go to `docs/demo/`) |

## 5. Code Shape

```ts
// video/src/Root.tsx
<Composition id="teaser-9x16"  component={Teaser}   width={1080} height={1920} fps={30} durationInFrames={420} />
<Composition id="teaser-16x9"  component={Teaser}   width={1920} height={1080} fps={30} durationInFrames={420} />
<Composition id="launch-9x16"  component={Launch}   width={1080} height={1920} fps={30} durationInFrames={1080} />
<Composition id="launch-16x9"  component={Launch}   width={1920} height={1080} fps={30} durationInFrames={1080} />
<Composition id="gameplay-9x16" component={Gameplay} width={1080} height={1920} fps={30} durationInFrames={1560} />
<Composition id="gameplay-16x9" component={Gameplay} width={1920} height={1080} fps={30} durationInFrames={1560} />
// each scene reads useVideoConfig() and picks a vertical or horizontal layout
export function raceAt(frame: number, field: number, seed: number): { progress: number[]; rank: number[] } // pure, deterministic
```
Render: `npx remotion render <id> ../docs/demo/launch/<id>.mp4 --codec h264 --crf 18 --audio-codec aac`.

**UNVERIFIED:** U1 latest Remotion 4.x version and its Chromium requirement vs the pre-installed Chromium → `npx remotion versions` on install. U2 render time for 6 files in the cloud workspace → time the teaser first.

Licence: Remotion Free License covers individuals and organisations of up to 3 people, commercial use included (remotion.dev license FAQ, read 2026-11-29). Owner is a solo founder (Q3 closed): Free License applies.

## 6. UI/UX Changes (Lo-Fi)
None in the app. Visuals follow `docs/design/v1.1/`.

## 7. Flowchart
```mermaid
flowchart LR
  S[render-sfx.mjs → wav] --> R[Remotion compositions]
  R --> T[stills at busiest frames → owner check] --> F[full render ×6] --> L[loudness + copy lint + size check] --> O[owner approval] --> P[post]
```

## 8. Verification Plan
1. Before the full render: stills (`npx remotion still`) at the busiest frame of each scene, both ratios, reviewed by the owner.
2. `ffprobe` each output: size, fps, duration, codec, ≤ 50 MB.
3. `ffmpeg -af loudnorm=print_format=json` ≈ −14 LUFS integrated.
4. Copy lint over `video/src/**` (DoD 7).
5. Owner watches all six on a phone and a laptop.

## 9. Open Questions
| # | Question |
|---|---|
| — | No open questions. |
