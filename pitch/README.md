# DuckWek pitch (plan 0025)

Open `index.html` in Chrome, Edge or Safari (double-click works, no internet needed).

| Key | Action |
|---|---|
| → / Space / Enter / click right side | next slide |
| ← / click left side | previous slide |
| F | full screen |
| click the video | pause / play |

- 10 slides, each animates in. Slide 5 plays `media/tutorial.mp4` (about 32 s) with sound when it opens; if the browser blocks it, click **Play**. Keep the whole `pitch/` folder together: a single downloaded `index.html` has no video.
- `#5` at the end of the address opens slide 5 directly.
- The tutorial video is rendered from `video/` (composition `tutorial-16x9`): the app's real screens, and the race computed by the real engine (`backend/app/Engine/Race.ts`) on Merapi Ring. Wallet, payments and taps are scripted.
- Fonts: Lilita One and Rubik (SIL Open Font License, files in `fonts/`).
