# DuckWek launch videos (Remotion)

Self-contained Remotion project (plan `docs/plans/0019-launch-videos.md`). It has its own `package.json` and
`node_modules`; nothing here is shared with `frontend/`.

```bash
cd video
npm install
npm run sfx                 # needs Playwright + Chromium (npx playwright install chromium); renders public/audio/{teaser,launch,gameplay}.wav from the app's sound recipes
npm run studio              # preview
npm run render:real         # renders the real app screens → public/real/{phone,stage}.mp4 (run before render)
npm run render              # six MP4s → ../../duckwek-demo-video/launch/
```

| Composition | Size | Length |
|---|---|---|
| `teaser-9x16` / `teaser-16x9` | 1080×1920 / 1920×1080 | 20 s |
| `launch-9x16` / `launch-16x9` | 1080×1920 / 1920×1080 | 36 s |
| `gameplay-9x16` / `gameplay-16x9` | 1080×1920 / 1920×1080 | 52 s |
| `story-9x16` / `story-16x9` (plan 0021) | 1080×1920 / 1920×1080 | 30 s |

- Ducks, tracks and colours are copies of `frontend/components/duck/DuckSvg.tsx`, `backend/app/Engine/TrackGeometry.ts`
  (Kali Code Sprint), `docs/design/v1.1/nft-circuit.dc.html` (Merapi Ring) and `docs/design/DESIGN_SYSTEM.md`.
- Gameplay uses the real frontend (plan 0019 v1.5): `phone-app` mounts the components of `frontend/app/play/ui.tsx`
  (Splash, Connect, SignInPrompt, JoinTicket, Hatch, Lobby, GridSlot, RaceView, PhotoFinish, Result) and `stage-app`
  mounts `StagePage` from `frontend/app/stage/[code]/ui.tsx`, imported through the `@` alias to `../frontend`.
  Only the data is scripted: `src/real/script.ts` feeds mocks of `useSession`, `useRoomLive`, sound, socket and HTTP
  (`src/mocks/*`, aliased in `remotion.config.ts`). No network, no staging. `src/real/clock-loader.cjs` gives frontend
  files a virtual `requestAnimationFrame`/`performance` and `src/real/clock.tsx` syncs CSS animations to the frame.
  `scripts/sync-css.mjs` copies `frontend/app/globals.css`. Render these two with `--concurrency=1` (canvas state
  carries between frames): `bash scripts/render-real.sh`. The video stays labelled "GAMEPLAY ANIMATION" (scripted race).
- Sound: `scripts/render-sfx.mjs` ports the oscillator/noise recipes of `frontend/lib/sound.ts` to `OfflineAudioContext`;
  cue times live in `scripts/cues.mjs`. Teaser and gameplay have their own original scores (`scripts/score-teaser.mjs`,
  `scripts/score-gameplay.mjs`, instruments in `scripts/score-kit.mjs`; synthesized, no samples), mixed with
  `GAIN=12dB LIMIT=0.75` (teaser) / `GAIN=19dB LIMIT=0.7` (gameplay) / `GAIN=20dB LIMIT=0.7 LIMOPTS=attack=5:release=50` (story, built on the app's lobby and race themes, `scripts/score-story.mjs`), `LIMOPTS=attack=5:release=80:asc=1` in `scripts/mux-audio.sh`. Licence: Remotion Free License (solo founder).
