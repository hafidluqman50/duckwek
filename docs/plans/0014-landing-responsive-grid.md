# Landing Page, Responsive Play and MotoGP Grid

| | |
|---|---|
| **Version** | 1.10 |
| **Status** | Approved by owner 2026-11-29 (v1.7 scope: landing viewport fit) |
| **Date Created** | 2026-11-16 |
| **Last Updated** | 2026-11-29 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-11-16 | Initial draft from the approved canvas designs (`docs/design/v2/`) |
| 1.1 | 2026-11-16 | Owner approved. §9 Q1–Q3, Q5 closed. §2 DoD 3/9: "Host a room" → `/play/create` (new route, same `PlayPage`, starts on `create`); copy lint uses an allowlist for denial phrases ("No prize pool", "No betting"). §4: added `app/play/create/page.tsx`, move `spriteOf` out of stage `ui.tsx`, landing contracts table reads `lib/config.ts`. §5 U1 resolved: Standard "No Charge" GSAP licence covers commercial use incl. plugins (owner pasted licence text 2026-11-16); lockfile pins the version. §8: tests are `.mjs` scripts in `frontend/__tests__/`, Playwright only for screenshots. |
| 1.2 | 2026-11-16 | Implementation notes. §1/§3.1 landing contracts table: `lib/config.ts` had no addresses (the frontend talks to the backend only), so it now exposes `CONTRACTS` from `NEXT_PUBLIC_*_ADDRESS` env vars (documented in `.env.example`); a missing address hides its row, the header follows `NEXT_PUBLIC_CHAIN_ID`. §4: hook is `lib/useScrollStory.ts` (Impacted Files wins over the §5 path); `slotOf` lives in `lib/gridSlot.ts` (pure, testable by `node --experimental-strip-types`) instead of `MotoGrid.tsx`; `MotoGrid` draws the whole grid on one canvas (only slots in the camera window), `GridMinimap` is separate; `RacePanel` added to `RaceScreens.tsx`; `useWide` hook added. §3.2: the right panel is built for the race screen only; room info / part detail panels for home, lobby, garage are NOT built (those screens use 2 columns). §2 DoD 9 copy lint is scoped to the 0014 surfaces; existing Garage / My Duck copy ("Duck NFT", rarity) is removed by plan 0013. `/play/create` URL is kept with `history.replaceState` so the component stays mounted. The landing demo counter is labelled DEMO. |
| 1.3 | 2026-11-17 | Verification run on the staging deployment: `next build` passes (routes `/`, `/play`, `/play/create`, `/stage`, `/stage/[code]`, `/join/[code]`); landing checked at 1440 px and at a true 390 px viewport (menu, stacked CTAs, demo lane fit, no horizontal overflow); `/play` splash unchanged on phone. Still open: 768 and 1024 px, the 200-entrant fps measurement (U3), Lighthouse, reduced motion. |
| 1.4 | 2026-11-23 | Naming only: design folder renamed from `docs/design/v2/` to `docs/design/v1.1/` (the release is 1.1, not v2). |
| 1.5 | 2026-11-28 | Owner bug report: landing is cut off. New §3.4 Viewport fit (measured on the deployment): desktop first screen fits `100dvh`, the pinned How-it-works section is exactly `100dvh` and pins only on wide + tall viewports, phone layout follows `landing-phone.dc.html`. §4 adds the landing files and `__tests__/landing-viewport.mjs`. §8 adds item 6. §9 adds Q6. |
| 1.6 | 2026-11-28 | Owner: the desktop hatch section (pinned, egg animation) is correct; on phone the pin gets stuck. §3.4 rule 3 How it works (phone) replaced: no pin, each card has its own scene (QR pulse + check, egg wobble + crack, duck runs) played once when the card enters the viewport. Design `docs/design/v1.1/landing-phone.dc.html` updated. §8 item 6 adds the phone scene check. |
| 1.7 | 2026-11-28 | Owner clarified scope. Desktop: only the hero changes (fills `100dvh`, Play now / Host a room / pills never cut). The desktop How-it-works pin and egg animation stay exactly as built: §3.4 rule 2 now only turns the pin off below 768 px; the `100dvh` pin height and min-height gate are removed. |
| 1.8 | 2026-11-29 | Owner approved the v1.7 scope ("ya") and the test tooling. §4 and §8 item 1/6: the viewport and screenshot checks use Puppeteer with the installed Google Chrome, the same way `__tests__/stage/perf.mjs` already does, instead of Playwright (nothing new to install; Playwright is not in the repo). No scope change. |
| 1.9 | 2026-11-29 | Verification record for v1.7. Implemented in `components/landing/*`, `lib/useScrollStory.ts` (pin created only inside `gsap.matchMedia('(min-width: 768px)')`), `app/globals.css` (`fit` variant = min-width 768 and min-height 640; phone scene keyframes) and the new `PhoneScene.tsx`. `__tests__/landing-viewport.mjs` ran against `next dev` at 375×667, 390×844, 412×915, 768×1024, 1280×720, 1366×768, 1440×900, 1920×1080: all 31 checks passed (no horizontal overflow; hero pills and buttons inside the first screen at ≥ 768×640, last pill bottom 613/652/704/797/904 px; no pin spacer below 768 and the page scrolls without stalling; the three phone scenes reach their final frame; the desktop pin still exists). Not covered: Lighthouse, a real phone, Q6 (Garage hidden on phone) still awaits the owner. |
| 1.10 | 2026-11-29 | Design `docs/design/v1.1/landing-desktop.dc.html` updated to §3.4 rule 1: nav fixed at 92 px, hero `height: calc(100dvh − 92px)` (min 548 px), h1 / intro / buttons / lane rows / ducks sized with `dvh` clamps. No other section changed. |

> **Handoff to Claude Code.** Read `AGENTS.md`, `docs/design/DESIGN_SYSTEM.md` and `docs/design/v1.1/README.md` first. Draft: no code until the owner sets Status to Approved. This plan is frontend only and does **not** depend on the v1.1 contracts (`0013`); it can ship on the current build. Copy that names contracts (addresses table on the landing) reads from `frontend/lib/config.ts`, so it switches to v1.1 by config.

---

## 1. Problem Statement

1. `/` redirects to `/play`. There is no page that explains DuckWek to someone who is not in the room, and nothing to link from socials or the pitch.
2. `/play` is locked to a 440 px column (`app/play/ui.tsx`, `maxWidth: 440`). On a laptop it looks like a phone floating in a purple field.
3. The stage starting grid is a flat 20-column table (`app/stage/[code]/ui.tsx`, "STARTING GRID"). The owner wants a MotoGP-style grid.

## 2. Definition of Done

1. `/` is a landing page matching `landing-desktop.dc.html` and, at ≤ 430 px, `landing-phone.dc.html`. CTAs: **Play now** → `/play`, **Host a room** → `/play` host flow.
2. Landing motion per `docs/design/v1.1/README.md` (GSAP + ScrollTrigger), loaded only on `/`. `prefers-reduced-motion` shows a static page with all content.
3. `/join/[code]` still redirects to `/play?room=CODE`. Old links to `/` from QR codes keep working (QR points to `/join/...`, verify).
4. `/play` at ≥ 1024 px uses the 2-column layout of `play-laptop-race.dc.html` (sidebar nav, main, right panel with CHEER). Below 1024 px nothing changes visually.
5. CHEER on laptop also works with the Space key while the race screen is focused (owner to confirm, Q2).
6. Stage countdown shows the MotoGP grid (`stage-motogp-grid.dc.html`): rows of 3, staggered, numbered slots, pole by the start line, camera flyover pole → last row → pole, minimap. Order = join order (`e.i`). No engine or contract change.
7. Phone during countdown shows "your grid slot" (`play-phone-grid.dc.html`): P-number, row, local 3×3 grid around the player.
8. Lighthouse on `/` (mobile): no layout shift from the motion; LCP element is the hero headline.
9. No UI copy says bet, stake, jackpot, prize pool, rare, epic, Duck NFT.

## 3. Feature Description

### 3.1 Landing `/`
Sections (copy is in the design files; keep it verbatim unless the owner edits it): nav · hero (lane with ducks, "1 block = 1 step") · How it works (Scan, Hatch, Race; pinned) · The chain is the race clock (block strip) · For hosts (projector mock, Create a room) · Garage (parts: Layangan Wings, Turbo Tail, Iron Bill with slot + stats, 1 USDC) · No betting / contracts table (from config) · Photo-finish CTA · footer.

### 3.2 Responsive `/play`
- Breakpoint 1024 px. Above it: CSS grid `240px | 1fr | 400px`, header full width.
- `BottomNav` renders as a vertical sidebar; same items and handlers.
- Right panel content per screen: race → duck card, rank, top 5, CHEER; home/lobby → room info + wallet; garage/myduck → part detail. Screens that have no right-panel content use 2 columns.
- Sheets (`SignSheet`, `WalletSheet`) become centred dialogs ≥ 1024 px.

### 3.3 MotoGP grid (stage + phone)
- Slot position from index `i`: `row = floor(i/3)`, `col = i % 3`; x steps back per row, y per column, plus a diagonal stagger per column (see sample math in `renderVals()` of the design file).
- Flyover: a single transform on the grid layer, driven by the countdown seconds already on the stage (`countdown` from `race:countdown`). With ≤ 24 entrants no flyover; just show the grid.
- 200-slot performance: the existing stage draws ducks on canvas because 200 SVG nodes dropped to ~40 fps (comment in `ui.tsx`). The grid must also use the canvas sprites (`spriteOf`) or ≤ 24 visible DOM ducks plus canvas for the rest. Measure with `__tests__/stage/perf.mjs`.

### 3.4 Viewport fit (v1.5, owner bug report 2026-11-28)

Measured on `duckwek-app.vercel.app`:
- Phone 375×812: the pinned How-it-works block is 1259 px tall in an 812 px viewport. While pinned, card 3 and the egg strip are never visible.
- Laptop 1366×768: header + hero = 832 px, so the first screen cuts off the pills and the bottom of the lane.

Rules:
1. **Desktop/tablet (≥ 768 px wide and ≥ 640 px tall): the first screen (nav + hero) fits `100dvh` exactly — the Play now / Host a room buttons and the USDC only / Gas on us / No prize pool pills are always fully visible without scrolling.** This is the only desktop change. Hero height `calc(100dvh − nav)`; sizes scale with height so nothing overflows: h1 `clamp(44px, min(7vw, 10.5dvh), 104px)`, lane row `clamp(40px, 7.2dvh, 74px)`, lane duck `clamp(48px, 9dvh, 96px)`, vertical padding in `dvh` clamps. Below 640 px tall: natural height, normal scroll.
2. **How-it-works pin:** desktop (≥ 768 px) unchanged: same pin, same egg timeline. Below 768 px the pin is not created (`gsap.matchMedia('(min-width: 768px)')`); the phone uses rule 3.
3. **Phone (< 768 px) follows `landing-phone.dc.html`:**
   - Hero: badge, h1 56 px, intro 16 px, lane with 4 ducks (no name tags, no "1 block = 1 step" sticker, no DEMO label), 52 px rows. The Play now / Host a room buttons stay (DoD 1), full width and stacked.
   - How it works: **no pin, no scroll hijack.** Each of the three cards has its own scene strip (`landing-phone.dc.html`): 1 QR pulses then a check pops; 2 the egg wobbles then cracks; 3 the duck runs to the finish. A scene plays **once** when its card is ≥ 60 % in view (IntersectionObserver or a non-pinned ScrollTrigger with `once: true`), ~1.2–1.8 s each, CSS transforms only. Reduced motion: final frame shown, no animation. The desktop pinned version (≥ 768 px) stays as it is.
   - The chain is the race clock: text only (no block strip, no bar).
   - For hosts: no projector mock; full-width Create a room.
   - Garage: hidden below 768 px (the phone design has no Garage section) — see Q6.
   - Contracts: DuckWekRace and DuckWekVault rows only.
   - Photo finish: title 50 px, full-width Play now.

## 4. Impacted Files

| Path | Change |
|---|---|
| `frontend/app/play/create/page.tsx` | [NEW] route `/play/create`: renders `PlayPage` starting on `create` (Reuse check: `app/play/page.tsx` read; same component, only the first screen differs). |
| `frontend/components/stage/sprites.ts` | [NEW] `spriteOf` moved out of `app/stage/[code]/ui.tsx` so `MotoGrid` can share it. |
| `frontend/app/page.tsx` | MODIFY: render landing instead of `redirect('/play')` |
| `frontend/components/landing/*` | [NEW] Hero, HowItWorks, BlockClock, Hosts, Garage, Contracts, FinalCta. Reuse check: no marketing components exist; reuse `components/ui/kit.tsx` buttons/pills and `DuckSvg`. |
| `frontend/lib/useScrollStory.ts` | [NEW] GSAP setup + reduced-motion guard (client only, dynamic import) |
| `frontend/package.json` | MODIFY: add `gsap` (UNVERIFIED U1) |
| `frontend/app/play/ui.tsx` | MODIFY: container responsive, 2/3-column grid ≥ 1024 px |
| `frontend/components/play/Shell.tsx` | MODIFY: `BottomNav` sidebar variant, sheets as dialogs on wide screens |
| `frontend/components/play/RaceScreens.tsx` | MODIFY: right panel (rank, top 5, CHEER) on wide screens; grid slot screen on phone during countdown |
| `frontend/app/stage/[code]/ui.tsx` | MODIFY: replace the 20-column STARTING GRID block with the MotoGP grid + flyover + minimap |
| `frontend/components/landing/{Hero,HowItWorks,BlockClock,Hosts,Garage,Contracts,FinalCta}.tsx` | MODIFY (v1.5): §3.4 viewport fit and phone layout |
| `frontend/lib/useScrollStory.ts` | MODIFY (v1.7): create the How-it-works pin only at ≥ 768 px; phone card scenes play once on view |
| `frontend/__tests__/landing-viewport.mjs` | [NEW] (v1.5) Puppeteer viewport assertions (same setup as `__tests__/stage/perf.mjs`), §8 item 6 |
| `frontend/app/layout.tsx` | MODIFY: metadata for the landing (title/description/OG) |

## 5. Code Shape

```ts
// components/landing/useScrollStory.ts
export function useScrollStory(root: RefObject<HTMLElement>): void   // registers ScrollTrigger timelines; no-op when reduced motion
// components/stage/MotoGrid.tsx (new, used by stage ui.tsx)
export function MotoGrid(p: { entrants: GridEntrant[]; countdown: number; dense: boolean }): JSX.Element
export function slotOf(i: number): { row: number; col: number; x: number; y: number }   // pure, unit-tested
// components/play/GridSlot.tsx (phone countdown)
export function GridSlot(p: { entrants: GridEntrant[]; myIndex: number; countdown: number }): JSX.Element
```
Call flow unchanged: stage/phone already receive `race:grid` and `race:countdown`.

**UNVERIFIED:**
- ~~U1 GSAP licence~~ RESOLVED v1.1: Standard "No Charge" licence, commercial use and all plugins free; only no-code animation builders competing with Webflow are prohibited.
- U2 Next.js 16 client-component / dynamic import rules for GSAP → read `node_modules/next/dist/docs/` (required by `AGENTS.md`).
- U3 Stage fps with the grid at 200 entrants → `__tests__/stage/perf.mjs`.

## 6. UI/UX Changes (Lo-Fi)

See `docs/design/v1.1/` files listed in DoD. Do not invent sections; do not add decorative motion to `/play` or `/stage` beyond the grid flyover (DESIGN_SYSTEM §6).

## 7. Flowchart

```mermaid
flowchart LR
  L[/ landing/] -->|Play now| P[/play]
  L -->|Host a room| H[/play host flow]
  Q[QR /join/CODE] --> P
  P -->|≥1024px| W[2-3 column layout]
  P -->|<1024px| M[phone layout]
  S[/stage countdown] --> G[MotoGP grid + flyover] --> R[race]
```

## 8. Verification Plan

1. Visual check of every screen against its `.dc.html` at 390, 768, 1024, 1440 px (Puppeteer screenshots in `frontend/__tests__/`).
2. `slotOf` unit test: rows of 3, pole = index 0 at the front, deterministic.
3. Stage perf script at 200 entrants: ≥ 55 fps during countdown (U3).
4. Reduced motion: landing renders all sections with no ScrollTrigger pins.
5. Copy lint: grep build output for banned words (DoD 9).
6. (v1.5) `__tests__/landing-viewport.mjs` at 375×667, 390×844, 412×915, 768×1024, 1280×720, 1366×768, 1440×900, 1920×1080: no horizontal overflow; at ≥ 768×640 the hero's bottom ≤ `innerHeight` on load; below 768 px no pin spacer exists and scrolling never stalls (scrollY increases on every wheel/touch step through How it works); each phone card scene reaches its final frame after entering the viewport. Screenshots attached to the PR.

## 9. Open Questions

| # | Question |
|---|---|
| Q1 | CLOSED: "Host a room" → `/play/create`; "Play now" → `/play` unchanged. |
| Q2 | CLOSED: Space = CHEER on laptop (≥1024px, race screen) only; mobile taps. |
| Q3 | CLOSED: contracts table shown now, addresses read from `lib/config.ts`. |
| Q5 | CLOSED: `.mjs` scripts + Playwright screenshots only. |
| Q6 | (v1.5) Garage on phone: hide it as the phone design does, or keep a compact version? Draft: hide. |
