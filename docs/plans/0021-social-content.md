# Social Content — Posting Rhythm + Story Video "The Duck Who Wanted to Race"

| | |
|---|---|
| **Version** | 1.4 |
| **Status** | Approved by owner 2026-12-01 ("Oke boleh. atur aja.") |
| **Date Created** | 2026-12-01 |
| **Last Updated** | 2026-12-01 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-01 | Initial draft. Owner (2026-12-01): wants a posting routine and, as the next post, a casual storytelling video: a duck watches its favourite racers battle on TV, gets hooked, learns to race, races inside the DuckWek UI, and wins. Different sound from the teaser. Mainnet is live; marketing push held until after Monad After Blitz Jogja (4–6 Dec). Captions English only. |
| 1.1 | 2026-12-01 | Owner asked whether colours or a parody of the real riders could be used. Decision: plain colours yes; no combination that makes a real rider recognisable (signature helmet designs, race numbers, nicknames, look-alike styling), parody included (promo content could read as endorsement). The TV duel keeps the **archetype**: calm, stylish veteran legend (**Blue Flash**, blue, helmet with white stars, #7) vs young aggressive challenger (**Red Comet**, red, helmet with a flame stripe, #21); last-lap battle, rubbing, crowd on its feet. Yellow is kept for our hero and DuckWek. |
| 1.2 | 2026-12-01 | Owner feedback on the story preview: music "terlalu treble", then asked to really replace the music while the duck watches TV and for Day 1–Day 9. Sound v3: warm master EQ (low shelf +5 dB, high shelf −9 dB at 3 kHz, low-pass 7 kHz) and a bass bed; energy above 2 kHz down from 24% to about 4%. New songs: 0–9 s a swung lo-fi night groove at 90 BPM (FM electric piano, Dm7–G7–Cmaj7–Am7, upright-style bass, boom-bap drums, busier under the TV duel); 12–18 s a funk montage at 120 BPM in C7 (slap bass, clav stabs, brass hits per panel, a half-second comic stop on the fall). Rest of §3.3 unchanged. Mix −14.7 LUFS, true peak −2.8 dBTP. Picture unchanged (audio re-muxed with `-c:v copy`). |
| 1.3 | 2026-12-01 | Owner: v3 music "terlalu terhambur secara tempo nada dan kesinambungan", the lo-fi was not lo-fi, use DuckWek's own musical style. Sound v4 replaces §3.3: one continuous piece built from the app's own lobby and race themes and its square/triangle timbres (`frontend/lib/sound.ts`), on a single grid for the whole video (eighth = 0.25 s, 120 BPM) and one key family (lobby in C major, race transposed to A minor). 0–9 s lo-fi lobby theme (half-time, swung, soft triangle keys, low-passed, tape wobble) with the race theme muffled from the TV; 9–12 s lobby theme on music box; 12–18 s lobby theme full band; 19–25 s race theme; the app's own fanfare at the win; lobby tag at the end. Mix −15.5 LUFS, true peak −2.8 dBTP (`GAIN=20dB LIMIT=0.7 LIMOPTS=attack=5:release=50`). |
| 1.4 | 2026-12-01 | Verification record. Owner approved the v4 cut ("Oke yang ini sudah mantap"). Written to `docs/demo/story/story-{9x16,16x9}.mp4` + `story-poster.png`: 30.0 s, 1080×1920 / 1920×1080, 30 fps, −15.5 LUFS, true peak −2.8 dBTP. Copy check: no real rider names, numbers or likenesses (fictional Blue Flash #7 / Red Comet #21), no domain, closing "Coming soon · On Monad". Expressive character in `video/src/story/Character.tsx`; scene in `video/src/scenes/Story.tsx`; score `video/scripts/score-story.mjs`; `render-all.sh` renders story too. Day 30 + race + win sections unchanged since v1. Posting calendar §3.1 still to be followed by the owner. |

## 1. Problem Statement
The teaser ("coming soon") is out. Between now and the launch push there is no plan for what to post, how often, or in what voice, and the next piece (a story video) needs a storyboard and its own sound.

## 2. Definition of Done
1. A posting calendar for X and Instagram Reels from 2 to 14 Dec 2026, one line per post (date, format, idea, caption hook).
2. Story video rendered in 9:16 (Reels) and 16:9 (X), ~30 s, own score + SFX that do not reuse the teaser's sound palette.
3. English captions for the story video (X + Reels).
4. Preview MP4s to the owner before anything is written to `docs/demo/`.

## 3. Feature Description

### 3.1 Posting rhythm (X + Reels, 2–14 Dec)
Rule of thumb: 3–4 posts a week on each, the same video cut for both (9:16 Reels, 16:9 X). No "Today"/date claims until the owner calls the launch.

| Date | Post | Idea |
|---|---|---|
| Tue 2 Dec | **Story video** (§3.2) | "The duck who wanted to race" — character, emotion, ends on "coming soon" |
| Thu 3 Dec | Build-in-public (X text + screenshot) | "Every Monad block = one step" explained with one screenshot of the race screen |
| Fri 4 – Sun 6 Dec | Live from After Blitz Jogja (photos/stories) | Showing DuckWek to builders; security-review workshop (contracts reviewed again) |
| Mon 8 Dec | Launch video (`launch-*.mp4`, already says "Live on Monad mainnet") | Only on the owner's go |
| Wed 10 Dec | Gameplay video (v1.8 cut) | "How a race works", step by step |
| Fri 12 Dec | Duck/parts spotlight | Layangan Wings, Turbo Tail, Iron Bill (1 USDC license) |
| Sun 14 Dec | Recap | First rooms / clips from real races (if any) |

### 3.2 Story video (~30 s, 120 BPM grid not required; own tempo)
Characters are original. **No real riders, names, numbers, liveries or likenesses** (no Rossi/Márquez, no #46/#93); the TV shows two fictional duck racers, "Blue Flash" (calm veteran legend, blue, #7) and "Red Comet" (young aggressive challenger, red, #21), in made-up colours and helmets.

| t | Scene | Motion | On-screen text |
|---|---|---|---|
| 0–4 s | Night, a small duck (our hero, yellow) on a sofa, TV glow | slow push-in on the TV | — |
| 4–9 s | On TV: two duck racers battle wheel to wheel, overtake, crowd roars | TV fills the frame, fast cuts, lean into corners | "His heroes." |
| 9–12 s | Hero's eyes go wide, stands up on the sofa, flaps | squash/stretch, sparkle | "One day…" |
| 12–18 s | Training montage: tiny duck falls, gets up, tries again (3 quick panels) | split panels, whip transitions | "Practice." |
| 18–25 s | The screen flips into **DuckWek**: projector grid, countdown, race on Kali Code Sprint, CHEER taps (real capture clips) | camera dives "into" the TV, then real app footage | "Now it's his race." |
| 25–28 s | Photo finish, hero wins, podium, soulbound title | freeze, flash | "Absolute Marvelous." |
| 28–30 s | Logo | — | "DuckWek · Coming soon on Monad" (no domain) |

Drawn with the existing duck set (`video/src/duck.tsx`); the app part reuses `public/real/*.mp4` (label "Gameplay animation" while real footage shows).

### 3.3 Sound (new palette, not the teaser's)
Original, synthesized, no samples. A warm "cartoon story" palette instead of the teaser's trailer synths:
- Intro: soft plucked-string melody (Karplus–Strong pluck = guitar/ukulele-like), TV hum.
- TV battle: muffled through a "TV" filter — engine-like buzz sweeps on overtakes, crowd swells.
- "One day…": music box chime + whistle melody.
- Training: bouncy pizzicato + cartoon boings on falls, slide-whistle up on the retry.
- DuckWek race: drums kick in, the pluck melody becomes the lead, engine buzz for the pack, CHEER = cartoon "honk" + whoosh.
- Win: brass-like fanfare stab (detuned square/saw), crowd, music box ending.
Mix target −14 to −16 LUFS, true peak ≤ −1 dBTP.

### 3.4 Captions (English, draft)
- X: "He watched his heroes battle on TV. He fell. He got up. Now it's his race. 🦆🏁 DuckWek, coming soon on Monad."
- Reels: "Every champion starts on the couch 🛋️🦆 Watch → practice → race. Live duck racing for the whole room, on Monad. Coming soon. #Monad #DuckWek #OnchainGaming"

## 4. Impacted Files
`video/src/scenes/Story.tsx` (new), `video/src/Root.tsx` (story-9x16, story-16x9), `video/scripts/score-story.mjs` (new), `video/scripts/score-kit.mjs` (add pluck, slide whistle, music box, TV filter), `video/scripts/cues.mjs`, `docs/demo/story/` (outputs after approval). `frontend/` untouched.

## 5. Verification Plan
Stills contact sheet both ratios; copy lint (no bet, stake, jackpot, prize pool except "No prize pool", rare, epic, Buroq, Alpine, Duck NFT; no real rider names/numbers); `ebur128` loudness; preview MP4 to owner.

## 6. Open Questions
None blocking. Calendar dates can move; the launch-video date is the owner's call.
