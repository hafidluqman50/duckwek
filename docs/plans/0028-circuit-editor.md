# Circuit Editor: Build a Circuit That Is Not a Real One

| | |
|---|---|
| **Version** | 4.5 |
| **Status** | Draft — awaiting owner approval |
| **Date Created** | 2026-12-26 |
| **Last Updated** | 2026-12-27 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-26 | Initial draft. Owner asked for the shape of the circuit editor and for a way that keeps creators from copying Grand Prix circuits (Red Bull Ring and others), because the creator would carry the legal risk. Number 0028, because an earlier plan 0027 was merged into 0026 |
| 1.1 | 2026-12-26 | §3.3, §4: the promise checkbox is a DuckWek sticker checkbox instead of the browser default (owner request); prototype updated |
| 2.0 | 2026-12-26 | All sections. Owner: why a template, why not build from zero and add roads? The template is no longer the way in; a circuit is built road by road from the start line, and the template becomes the optional *Surprise me*. The shape check, not the template, stops copies (§1.1). §5: Before/After added for every modified symbol; the API follows the prepare/submit pattern of `Withdraw`. Layout edits after the mint and the report form left the scope (§3.6) |
| 2.1 | 2026-12-26 | §3.1, §3.2: drawing rules added after the owner found the build step odd (placed roads never change shape, the map does not jump, corner handles sit on the road, the distance counts placed roads only). §1.1, §8: numbers measured again on the new prototype |
| 3.0 | 2026-12-26 | All sections from §1.1. Owner: dragging is very hard, and "need space" makes no sense. Road buttons are replaced by dots: tap to add, drag freely, and the app converts the dots into on-chain segments. Nothing is refused while drawing. The real-circuit check gets a second test (overlay), because simplified tracings of Barcelona, Silverstone, COTA and Istanbul passed the first one. The projector draws a narrower road when a circuit needs it. Length errors are gone: the circuit is scaled |
| 4.0 | 2026-12-26 | All sections. Owner: DuckWek is decentralized, and there must never be an approval role. The review page, the reviewer check, *Approve*, *Reject* and the pending queue are removed. A circuit that passes the automatic checks is minted right after the signature. The real-circuit limits are stricter (12 % and 0.75, were 9 % and 0.85), because no person looks after them. New: at most 3 circuits per wallet per day, because DuckWek pays the gas |
| 4.1 | 2026-12-26 | §3.5: the owner handles copyright claims himself with the existing `setActive(id, false)`. It stays in the contract |
| 4.2 | 2026-12-26 | Owner decisions: the relayer pays all gas, 3 circuits a day is confirmed. §3.7, §4, §5: new signed *Stop renting* and *Change rent*, so `TrackNFT` changes. §3.5, §4, §5: the table `track_submissions` is dropped; `payments` holds the row and its recovery finishes a mint after a crash. §2, §3.4, §5, §6: the editor also opens from the Market, publishing ends in My shop (`0015`), and the button reads *Next* as in the design. §8 steps 4 and 6, §9: updated |
| 4.3 | 2026-12-26 | New last section *As built*: the differences between this plan and the written code, and what was measured in the browser |
| 4.4 | 2026-12-26 | §3.4: owner decided that a name already in use is refused |
| 4.5 | 2026-12-27 | §3.4, §3.7, §4: the audit fixes that touch circuits. Code and tests are in `0015` §3.7, §5.4 and §8 |

Interactive prototype: `docs/design/v1.1/circuit-editor.html` (open it in a browser; it runs the rules of §3).

---

## 1. Problem Statement

Creators will be able to build circuits and earn half of the rent and half of every ticket (`FINANCE.md` §3). Today "Custom track" is a card marked SOON and there is no editor. If a creator rebuilds the Red Bull Ring, three facts make it serious:

1. **The outline itself can be protected, not only the name.** The Nürburgring states that its track silhouettes are registered as figurative trademarks at EUIPO and DPMA ([licensing page](https://mobile.nuerburgring.de/business/vip-business/licensing?locale=en)). Other circuits were not checked. Circuit owners do charge games: Silverstone's licence was reported at more than 200,000 USD ([The Drive, 2026-12-04](https://www.thedrive.com/news/real-tracks-are-becoming-too-expensive-for-racing-games)).
2. **It is not only the creator's problem.** The DuckWek relayer sends the mint and the protocol takes the other half of the income. UU 28/2014 Art. 10 and 114 address the manager of a trading place who knowingly allows infringing goods ([text](https://peraturan.go.id/files/uu28-2014bt.pdf)). Whether that covers DuckWek is a question for a lawyer.
3. **It cannot be undone.** `TrackNFT.sol` has no name setter, keeps every layout version, and `tokenURI` still draws a track that `setActive(false)` has blocked. A copy has to be stopped before the mint.

This is a safeguard, not legal advice and not a guarantee that a circuit is free of claims.

### 1.1 What was measured

40 real circuits (`bacinger/f1-circuits`, MIT), in the prototype, with the same `walk` and curve as `Segments.ts`.

| Question | Result |
|---|---|
| Real circuits traced with 10, 16 or 24 dots, two runs | **0 of 480 accepted** |
| Traced with every dot moved by up to 3 % or 6 % of the size, two runs | 1 of 1,920 accepted. The limits of v3.0 let 5 of 960 through in the same test |
| Red Bull Ring traced with 14 dots | Refused: the lines are 3.6 % apart, the limit is 12 % |
| Own loops (6 to 12 dots around a centre) | 646 of 700 accepted (92 %). The others get *Fix it for me* |
| Does one test alone do it? | No. Corner order alone lets simplified tracings pass; overlay alone lets stretched copies pass |
| *Fix it for me* on 40 traced circuits | 40 of 40 become acceptable |
| Dot against finger while dragging | 0 px apart (up to 6 px when it snaps to a straight line) |
| Time | 0.2 ms per drag step; 55 ms for the full check after letting go, on the cloud machine. Phone: `UNVERIFIED` (§8 step 5) |

## 2. Definition of Done

1. A creator starts from the start line and builds a closed circuit on a phone by tapping and dragging.
2. A dragged dot stays under the finger, and no move is refused.
3. When a circuit cannot be used yet, one short line says why, a red spot shows where, and *Fix it for me* repairs it.
4. A layout that fails the real-circuit check cannot be submitted, from the editor or by a hand-made request.
5. Names of real circuits, series, sponsors and riders are refused.
6. A circuit that passes is minted and can be rented right after the signature. No person approves it, and no role, page or endpoint for that exists.
7. The holder of a circuit stops renting it, starts again or changes the rent with one signature and without MON.

## 3. Feature Description

### 3.1 Build: tap and drag

- The map shows a short road with the start line and a dot at each end.
- **Tap the map:** the road goes there. **Tap the green dot:** the loop closes. The button *Close the loop* does the same.
- **Drag a dot:** it follows the finger. Other dots do not move. It snaps gently when it is almost level, upright or diagonal to its neighbour.
- **Pull the road itself:** a new dot appears there.
- Tap a dot to select it, then *Remove dot*. *Undo* goes back one step.
- *Surprise me* fills in a random DuckWek loop. It must be changed before it can be submitted.
- Building and shaping are one screen; the loop can be edited until it is submitted. Up to 24 dots.

### 3.2 From dots to segments

The contract stores roads in 8 directions and 20 m steps. The creator never sees this. `encodeCircuit` turns each stretch between two dots into one to three pieces, spreads the rounding so the loop closes, keeps corners on their dots, and turns a tall circuit on its side so it fills the projector. The map always draws the encoded road, so what the creator sees is what is minted.

### 3.3 Rules

| Rule | Value | What the creator sees |
|---|---|---|
| Length | 1.0 to 4.1 km (`lapTicks` range) | Nothing. The circuit is scaled to fit |
| Roads apart | 90 px on the projector | "Roads touch at the red spot" |
| No U-turn on the spot | the format has no 180° turn | "The red corner is too sharp" |
| Not a real circuit | lines at least 12 % of the radius apart, **and** corner order under 0.75 alike | "Looks like a real circuit. Change it a bit" |
| Laps | 1 to 9, at most 160 steps per race | The + button stops |

The rules never block a move. They are checked when the finger lifts, and only the last button changes: *Next* when all is well, *Fix it for me* when not. The app does not name the real circuit.

**Narrower road on the projector.** The stage always draws a 150 px road, so two roads must be 150 px apart; that caused most of the "need more space" messages. The stage will draw the road between 90 and 150 px wide, as wide as the circuit allows. Platform circuits keep 150 px.

### 3.4 Name, rent, promise

- The name check folds case, accents and digits ("R3d Bull"). Names are permanent, so it runs before the signature.
- A name that a part or a circuit already uses is refused too, with the same rule as `0015` §3.3. The allowed characters are the same as for a part, in the contract too.
- Rent starts at 1.00 USDC, minimum 0.10 (`minRent`).
- Required checkbox: "I made this shape myself. It does not copy a real circuit, a game or another creator." The text version and time are stored. It follows the design system: 36 px box, 4 px black outline, hard shadow, `accent` fill with an ink tick; the whole card is the tap target and it stays a native checkbox for keyboard and screen readers.
- The creator signs `CreateTrack` once (deadline 14 days). No MON needed. The circuit then appears in My shop and in the Market (`0015`).

### 3.5 No approval

Nobody approves a circuit: not the owner, not another wallet. The server repeats every rule of §3.3 and §3.4, checks the signature, and the relayer mints at once. The backend only does this because `createCreatorTrack` is `onlyOperator`; it applies the same fixed rules to everyone.

- **Limit:** 3 circuits per wallet in 24 hours, because DuckWek pays the gas.
- **Failed mint:** the relayer retries as it does for every transaction. If it still fails, the row is `failed`, does not count for the daily limit, and the creator can press the button again; the same signature stays valid until its deadline.
- **What this accepts:** a copy that passes the automatic check goes live and stays on chain. In the test of §1.1 that was 1 of 2,400 attempts, for the 40 circuits in the reference set only. A circuit that is missing from the set is not recognised (§3.6).
- **Copyright claim:** the owner acts on it himself by calling the existing `TrackNFT.setActive(id, false)` from the owner wallet. New rentals stop and the holder cannot switch it back on. It is used only after a claim, never as a step before a circuit goes live. No page is built for it. The layout and the picture stay on chain.

### 3.6 Reference circuits and scope

The server keeps a 64-point outline and a 96-byte corner signature per circuit. They are not sent to the browser: the editor asks the server when the finger lifts. The dataset has no Assen, Sachsenring, Le Mans Bugatti, Jerez, Aragón, Valencia, Phillip Island, Motegi, Mandalika, Buriram, Misano or Brno. **They must be added before launch.** OpenStreetMap is the candidate source; its ODbL terms must be read first.

Out of scope: changing a layout after the mint (`publishLayout`), copies between DuckWek creators, reports, elevation, scenery.

### 3.7 Stop renting, change rent

`setActive` and `setRent` exist, but only the holder's own wallet can call them, which needs MON. Two new functions take the holder's signature instead, and the relayer sends them. The rules stay the same: at least 0.10 USDC, platform circuits cannot change their rent, and a circuit the owner stopped stays stopped. Rooms that are already open are not affected. A signed change that changes nothing is refused, and a wallet can make at most 20 changes in My shop in 24 hours (`0015` §3.7 R4). A circuit itself can still be transferred; the market-only rule is for parts. The buttons are in My shop (`0015` §3.5).

## 4. Impacted Files

| Path | Change |
|---|---|
| `backend/app/Engine/Originality.ts` | [NEW] score. Reuse check: `Segments.ts` has geometry only, no comparison |
| `backend/app/Engine/CircuitRules.ts` | [NEW] §3.3 rules and the name check. Reuse check: `SegmentLib.validate` on chain checks bytes, not the shape; nothing off chain validates a layout |
| `backend/app/Engine/data/references.json` | [NEW] signatures and outlines. Reuse check: no circuit data in the repo |
| `smart-contract/src/TrackNFT.sol`, `smart-contract/test/Market.t.sol` | MODIFY / [NEW, shared with `0015`]: §3.7 |
| `backend/app/Chain/abis.ts` | MODIFY: `trackNftAbi` gains `minRent`, `createCreatorTrack`, `TrackCreated` |
| `backend/app/Chain/TypedData.ts` | MODIFY: `createTrackTypes`, `trackDomain` |
| `backend/app/Chain/Relayer.ts` | MODIFY: `createCreatorTrack`, `setTrackActive`, `setTrackRent`, `trackIdOf`, no retry on the track errors |
| `backend/app/Chain/CatalogSync.ts` | MODIFY: `syncTrack(id)` split out of `syncTracks`, to read one circuit right after the mint |
| `backend/app/Models/Payment.ts`, `Repositories/Payment/PaymentRepository.ts`, `Services/Order/OrderService.ts` | MODIFY, shared with `0015`: kind `create_track`, count per day, recovery. Promise version and time, layout and signature go in `meta`. No new table |
| `backend/app/{DTOs/CircuitDTO,Interfaces/ICircuit}.ts`, `backend/app/Http/{Controllers,Services,Repositories,Requests}/Circuit/*`, `backend/routes/circuits/api.ts` | [NEW] same layout as `Withdraw`. Reuse check: `Catalog` is public and read only |
| `backend/routes/app.ts`, `backend/api-duckwek-docs.yaml` | MODIFY: mount and document `/api/circuits` |
| `frontend/lib/circuit.ts` | [NEW] dots, encoding, geometry rules, repair. Reuse check: `lib/track.ts` draws a finished path, it cannot edit or encode |
| `frontend/lib/track.ts` | MODIFY: `TrackGeo` gains `roadWidth` |
| `frontend/app/stage/[code]/ui.tsx` | MODIFY: road strokes and the sideways spread of the ducks follow `roadWidth` |
| `frontend/http/circuits/*` | [NEW] API client. Reuse check: `http/catalog` is read only |
| `frontend/components/play/CircuitEditor.tsx` | [NEW] three steps. Reuse check: no editor exists |
| `frontend/components/ui/kit.tsx` | MODIFY: add `Checkbox`; the kit has none |
| `frontend/components/play/Profile.tsx`, `frontend/app/play/ui.tsx` | MODIFY: the "Custom track" card and *Build a circuit* in the Market open the editor |
| `backend/test/engine/originality.test.ts`, `backend/test/e2e/circuit.e2e.ts` | [NEW] §8 |

`createCreatorTrack` keeps its arguments; only its signature check and name check change (`0015` §3.7 R2, R5). It is `onlyOperator`, so the backend is the only door.

## 5. Code Shape

### 5.1 Modified

**`TrackNFT.sol`**

```solidity
// Before
function setRent(uint256 trackId, uint96 rent) external { /* rights check and write in one body */ }
function setActive(uint256 trackId, bool active) external { /* rights check and write in one body */ }
// After: same rules; the bodies move into internal functions
function setRent(uint256 trackId, uint96 rent) external { _setRent(trackId, rent, msg.sender); }
function setActive(uint256 trackId, bool active) external { _setActive(trackId, active, msg.sender); }
// New
bytes32 public constant ACTIVE_TYPEHASH = keccak256("SetTrackActive(address holder,uint256 trackId,bool active,uint256 nonce,uint256 deadline)");
bytes32 public constant RENT_TYPEHASH = keccak256("SetTrackRent(address holder,uint256 trackId,uint96 rent,uint256 nonce,uint256 deadline)");
function setActiveWithSig(address holder, uint256 trackId, bool active, uint256 nonce, uint256 deadline, bytes calldata signature) external onlyOperator;
function setRentWithSig(address holder, uint256 trackId, uint96 rent, uint256 nonce, uint256 deadline, bytes calldata signature) external onlyOperator;
function _setRent(uint256 trackId, uint96 rent, address actor) internal;     // rights, minimum and write
function _setActive(uint256 trackId, bool active, address actor) internal;   // rights, block and write
```

`usedNonce` is the existing mapping. `holder` must hold the circuit when the transaction runs, so a signature given before a transfer stops working.

**`Chain/abis.ts` · `trackNftAbi`**

```typescript
// Before
export const trackNftAbi = parseAbi([
  // struct Track, nextId, track, rentOf, ownerOf, layoutOf
])
// After: the same entries, plus
  'function minRent() view returns (uint96)',
  'function createCreatorTrack(address creator, string name, bytes segments, uint16 laps, uint96 rent, uint256 nonce, uint256 deadline, bytes creatorSignature) returns (uint256 trackId)',
  'event TrackCreated(uint256 indexed id, address indexed creator, bool platform, uint96 rent, uint16 laps)',
```

**`Chain/TypedData.ts`**

```typescript
// Before: permitTypes, usdcDomain, withdrawalTypes, vaultDomain
// After: plus (field order from CREATE_TYPEHASH in TrackNFT.sol)
export const createTrackTypes = {
  CreateTrack: [
    { name: 'creator', type: 'address' }, { name: 'nameHash', type: 'bytes32' }, { name: 'segmentsHash', type: 'bytes32' },
    { name: 'laps', type: 'uint16' }, { name: 'rent', type: 'uint96' }, { name: 'nonce', type: 'uint256' }, { name: 'deadline', type: 'uint256' },
  ],
} as const
export const trackDomain = () => ({ name: 'DuckWekTrack', version: '1', chainId: env.chainId, verifyingContract: addresses.tracks })
```

**`Chain/Relayer.ts` · `write`** (stop at once on a contract refusal instead of three attempts)

```typescript
// Before
if (/revert|WrongStatus|…|AlreadyJoined|RoomFull/i.test(message)) break
// After
if (/revert|WrongStatus|…|AlreadyJoined|RoomFull|BadSignature|NonceUsed|Expired|BadSegments|BadName|BadLaps|RentTooLow/i.test(message)) break
```

**`Chain/Relayer.ts` · class `Relayer`, new methods**

```typescript
createCreatorTrack(track: CreateTrackArg, signature: Hex, onSigned: OnSigned): Promise<TxResult> // sends the mint
trackIdOf(transaction: TxResult): number // reads TrackCreated, like chainRoomIdOf
```

**`routes/app.ts`**

```typescript
// Before
app.use('/api/withdraw', withdrawRoutes)
// After
app.use('/api/withdraw', withdrawRoutes)
app.use('/api/circuits', circuitRoutes)
```

**`app/play/ui.tsx` · `Screen`**

```typescript
// Before
type Screen = 'splash' | 'connect' | 'join' | 'hatch' | 'home' | 'myduck' | 'garage' | 'create' | 'hosted' | 'lobby'
// After
type Screen = 'splash' | 'connect' | 'join' | 'hatch' | 'home' | 'myduck' | 'garage' | 'create' | 'circuit' | 'hosted' | 'lobby'
```

**`components/play/Profile.tsx` · `CreateRoom`**

```typescript
// Before
export function CreateRoom({ onCreate, busy }: { onCreate: (room: {…}) => void; busy: boolean })
// <div>… Custom track … <span>SOON</span></div>
// After
export function CreateRoom({ onCreate, onBuildCircuit, busy }: { onCreate: (room: {…}) => void; onBuildCircuit: () => void; busy: boolean })
// <button onClick={onBuildCircuit}>… Custom track … <span>BUILD</span></button>
```

**`components/ui/kit.tsx`**

```typescript
// Before: Button, Kicker, Title, Card, Pill, Dots, TrackThumb
// After: plus
export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) // native input under a sticker box
```

**`lib/track.ts` · `TrackGeo`, `buildTrackGeometry`**

```typescript
// Before
export interface TrackGeo { closed; laps; pts; cum; total; d; turns }
// After: plus
  roadWidth: number // 150, or less (never under 90) when two stretches of road are closer than that
```

**`app/stage/[code]/ui.tsx`**

```typescript
// Before
<path … strokeWidth="150" /> <path … strokeWidth="134" /> <path … strokeWidth="80" />
const lateral = entrant.human ? ((gridIndex * 29) % 30) - 15 : ((gridIndex * 53) % 70) - 35
// After
const roadScale = geometry.roadWidth / 150
<path … strokeWidth={150 * roadScale} /> <path … strokeWidth={134 * roadScale} /> <path … strokeWidth={80 * roadScale} />
const lateral = (entrant.human ? ((gridIndex * 29) % 30) - 15 : ((gridIndex * 53) % 70) - 35) * roadScale
```

### 5.2 New

```typescript
// backend/app/Engine/Originality.ts
export interface CircuitMatch { id: string; name: string; apart: number; cornerOrder: number }
export const MIN_APART = 0.12
export const MAX_CORNER_ORDER = 0.75
export function closestCircuits(segments: number[], count = 3): CircuitMatch[] // any start, angle, size, direction or mirror
export function isRealCircuit(segments: number[]): boolean                     // either limit is broken

// backend/app/Engine/CircuitRules.ts
export type LayoutProblem = 'open' | 'size' | 'touch' | 'sharp' | 'laps' | 'real_circuit'
export function layoutProblem(segments: number[], laps: number): LayoutProblem | null // first broken rule of §3.3
export function isReservedName(name: string): boolean // §3.4

// backend/app/Http/Services/Circuit/CircuitService.ts
check(segments: Hex, laps: number): { problem: LayoutProblem | null } // for the editor, rate limited, no names or scores
prepare(input: CircuitPrepareDTO): Promise<{ typedData }>            // checks the rules, returns what to sign
submit(input: CircuitSubmitDTO): Promise<{ tx: Hex; trackId: number }> // checks again, verifies the signature, daily limit, mints
completePublish(payment: Payment, transaction: TxResult): Promise<{ trackId: number }> // stores the circuit; also called by recovery, safe to run twice

// frontend/lib/circuit.ts
export type Dot = [number, number]                                    // metres on the map
export interface Encoded { segments: Hex; path: Pt[]; lengthM: number }
export function encodeCircuit(dots: Dot[], closed: boolean): Encoded   // §3.2
export function snapDot(dot: Dot, neighbours: Dot[]): Dot              // straight, upright or diagonal within 7°
export function roadProblem(encoded: Encoded): { kind: 'touch' | 'sharp'; at: Pt } | null
export function scaleToLength(dots: Dot[]): Dot[]                      // 1.0 to 4.1 km
export function repairCircuit(dots: Dot[], accepted: (dots: Dot[]) => Promise<boolean>): Promise<Dot[]> // Fix it for me
```

The browser checks touching roads and sharp corners by itself. Only the server knows the real circuits, so that check needs `POST /api/circuits/check` when the finger lifts.

**Call flow:** editor → `POST /api/circuits/check` after each change → `POST /api/circuits/prepare` → wallet signs `CreateTrack` → `POST /api/circuits/submit` → Joi → rules → signature check → daily limit → `payments` row `create_track` → `relayer.createCreatorTrack` → `completePublish` → `syncTrack` → rentable, in My shop.

**Deleted:** nothing.

`UNVERIFIED`: that `createTrackTypes` gives the digest the contract expects (§8 step 6); the gas of `createCreatorTrack` with 18 roads and of the two signed functions (§8 step 6); drag speed on a phone (§8 step 5); the race with 90 px roads and 100 ducks on the stage (§8 step 6). In the NFT picture (`TrackRenderer`, fixed road width) two close roads can touch; that is cosmetic.

## 6. UI/UX Changes (Lo-Fi)

```
 1 Build your circuit   2 Name it              3 My shop (0015)
┌───────────────────┐  ┌───────────────────┐  ┌───────────────────┐
│  ◉┄┄▓══●══●       │  │   duck on a lap   │  │      circuit      │
│  ┊        ║       │  │ Name  [         ] │  │ Angkringan Loop   │
│  ●════●═══●       │  │ Rent   - 1.00 +   │  │ 1.00 rent         │
│ Tap the green dot │  │ [x] I made this   │  │ [Stop renting]    │
│ undo remove surpr.│  │     shape myself  │  │                   │
│ km  corners  s    │  │                   │  │                   │
│ - 2 laps +        │  │                   │  │                   │
│ [Close the loop ] │  │ [Sign and publish]│  │ [Part] [Circuit]  │
└───────────────────┘  └───────────────────┘  └───────────────────┘
 last button: Close the loop → Next, or Fix it for me
```

At 1024 px and wider the same column sits in the centre of the `/play` layout.

## 7. Flowchart

```mermaid
flowchart TD
  A[Start line] --> B[Tap to add, drag to change]
  B --> C[Close the loop]
  C --> D{Rules, when the finger lifts}
  D -->|problem| E[Red spot, one line, Fix it for me] --> B
  D -->|fine| F[Name, rent, promise, one signature]
  F --> G{Server repeats the rules}
  G -->|fails| B
  G -->|passes| J[Relayer mints] --> K[Rentable]
```

## 8. Verification Plan

1. `backend/test/engine/originality.test.ts`: every reference circuit traced with 10, 16 and 24 dots, also mirrored, reversed and rotated. 16 and 24 dots: none accepted. Accepted ones are listed in the output, not hidden.
2. Same file: 1,000 own loops; at least 90 % accepted, and *Fix it for me* repairs the rest.
3. Same file: 10,000 random dot sets give segments that `SegmentLib.validate` accepts and that close within 20 m.
4. `backend/test/e2e/circuit.e2e.ts`: the traced Red Bull Ring, the name "Red Bull Ring", a foreign signature and a fourth circuit within 24 hours are refused. A valid circuit is minted without any other call. `Market.t.sol`: stop and rent by signature work for the holder only; a foreign, old, used or former holder's signature is refused; a circuit the owner stopped stays stopped.
5. A mid-range Android phone: drag stays under 16 ms per frame; `check` answers within 300 ms on mobile data.
6. Testnet: build → sign → live without a further step → rent by a second wallet → race with 100 ducks on a 90 px road → creator income visible → change rent → stop. All wallets hold 0 MON. Records the gas.
7. Five people who have not seen the editor finish a circuit on their own phone without help.
8. The owner tries to rebuild Mandalika by hand after its outline is added.

## 9. Open Questions

| # | Question | Draft |
|---|---|---|
| Q2 | Race cap of 160 steps for creator circuits? | Yes. Merapi Ring uses 74 |
| Q3 | Legal check of the promise text, and of minting without a review, before mainnet? | Yes, by a lawyer |

---

## As built

- The road width is a separate function `roadWidthOf(path, closed)` in `frontend/lib/track.ts`, not a field of `TrackGeo`.
- The new code gives the same result as the approved prototype on 3,000 of 3,000 random circuits. *Surprise me* gave a usable circuit 1,000 times out of 1,000.
- **Checked in a browser** (390 x 844 and 360 x 640): place dots, close the loop, *Surprise me* and drag, touching roads and *Fix it for me*, cancel and then sign, *Change rent*, *Stop renting*, and rent into Create room with the circuit already chosen. Not checked there: PostgreSQL, the public testnet and a real phone.
- **Open before launch:** `references.json` has no Grand Prix motorcycle circuits (Assen, Sachsenring, Le Mans, Jerez, Aragón, Valencia, Phillip Island, Motegi, Mandalika, Buriram, Misano, Brno).
