# Market: Parts, Circuit Rental, Creator Submissions

| | |
|---|---|
| **Version** | 3.7 |
| **Status** | Draft — awaiting owner approval |
| **Date Created** | 2026-11-16 |
| **Last Updated** | 2026-12-27 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-11-16 | Initial draft from the approved canvas designs and decisions D3–D11 of `0013` |
| 1.1 | 2026-11-23 | Naming only: the release is 1.1, not v2. The reference to plan `0013` now uses its renamed file `0013-mvp-v1.1-contracts.md`, the design folder is `docs/design/v1.1/`, and "v2 contracts" reads "v1.1 contracts". |
| 2.0 | 2026-12-26 | Owner: there must never be an approval role. The review queue, the admin page and every approve/reject step are removed. A part that passes the automatic checks goes on chain at once. Circuit submissions are owned by `0028`. `creator-submit-phone.dc.html` says *Put it on sale* |
| 2.1 | 2026-12-26 | §3: the owner handles copyright claims himself with the existing `setActive(typeId, false)` |
| 3.0 | 2026-12-26 | All sections, after the owner's design export and decisions (§1.1). Scope is the marketplace only. New: drawn parts stored in the contract, the creator's free licence, My shop, stop and restart by signature with gas paid by the relayer, power limits, measured gas and part power (§1.2). Removed: Resale tab, filters, layout edits, the new indexer (`CatalogSync` already reads the chain) and the table `part_submissions` (`payments` serves). The old Q1–Q3 are answered |
| 3.1 | 2026-12-26 | §1.1, §1.2, §3.3, §5.1, §9: owner decided the power limits: each stat at most 2, the sum at most 0. Q1 is closed. §1.2: a maximum of 3 was measured too |
| 3.2 | 2026-12-26 | New last section *As built*: the differences between this plan and the written code, and what was measured in the browser |
| 3.3 | 2026-12-26 | §3.3, *As built*: owner decided that a name already in use is refused |
| 3.4 | 2026-12-27 | §1.1 D9, new §3.7, §4, §5.4, §7, §8 steps 8 to 11: owner decided that a part is sold in the DuckWek Market only. The fixes for the contract audit of 2026-12-26 are added. §3.3: name characters. §4: `DuckWekVault` changes too |
| 3.5 | 2026-12-27 | §3.7 R6, §4, §5.4, §8 step 10: R6 is not built, because it opens an older audit finding again. The permit gets 200,000 gas instead of 150,000, after a measurement. *As built*: the audit fixes |
| 3.6 | 2026-12-27 | *As built*: three backend bugs found by the review of the changed lines |
| 3.7 | 2026-12-27 | *As built*: new testnet contracts |

> **Read first:** `AGENTS.md`, this plan, `0028` (building a circuit). Visual spec: the owner's design export of 2026-12-26 (`market-end-to-end`, screens 01–03, 05–09, 11–12, 19). Draft: no code until Approved.

---

## 1. Problem Statement

Players can only buy the 3 platform parts and rent the platform circuits. Nobody can make a part, sell it, see what it earned, or take it off sale. The contract also has only one fixed picture per slot, so a part that a player drew cannot exist as an NFT today.

**Scope, decided by the owner:** the marketplace only. Make a part, sell a part, buy a part, rent a circuit, My shop. Building a circuit is in `0028`. Home, My Duck, joining a room, the race and the wallet sheet keep their screens and their behaviour.

### 1.1 Decisions already made by the owner

| # | Decision |
|---|---|
| D1 | No approval role, ever. Code checks a submission; it goes live at once or is refused with the reason |
| D2 | The relayer pays all gas. A player never needs MON, also not to stop a sale |
| D3 | The drawing is stored in the contract |
| D4 | A creator uses their own part for free. Publishing gives the creator licence number one of that part; it does not count as a sale |
| D5 | No Resale tab |
| D6 | At most 3 parts per wallet in 24 hours |
| D7 | The platform parts get new power before the new contracts are deployed |
| D8 | Each stat from −2 to +2, and the sum at most 0: every plus is paid with a minus |
| D9 | A part is sold in the DuckWek Market only. A licence cannot be sent or sold anywhere else |

### 1.2 What was measured

**Gas of publishing a part** (`eth_estimateGas` on Monad testnet with the changed contract; MON = estimate × 1.1 relayer margin × 102 gwei mainnet price):

| | Gas | MON |
|---|---|---|
| Today, without a drawing | 230,448 | 0.026 |
| Drawing as in the design, plus the creator's licence | 407,103 | 0.046 |
| Largest drawing, plus the creator's licence | 453,092 | 0.051 |

Three parts a day cost DuckWek at most about 0.15 MON per wallet. Buying and joining do not get more expensive, because the drawing is stored apart from the part data.

**Part power** (all 52 allowed combinations with a sum of 0 to +2; real race engine; 100 races each per circuit and duck type; places gained in a field of 20 ducks without parts; only the two platform circuits):

| Limit on the sum | Combinations | Gain 4 places or more on **both** circuits |
|---|---|---|
| +2 (contract and design today) | 15 | **8** |
| +1 | 18 | 1 |
| 0 | 19 | **none** |

So the problem is wider than Turbo Tail and Iron Bill. With a limit of +2, any creator can sell a part that is strong everywhere, which breaks `FINANCE.md` §6 rule 4 ("no part wins on every track"). The owner chose 0 (D8). A sum of +3 was measured as well: 23 of 25 combinations are strong on both. A stat of 3 with a sum of 0 stays fair on the circuits, but Sprint has only 2 Boost and Tank only 2 Speed, so a minus of 3 would cost them only 2.

**Strong / Good / Weak without test races.** The engine already has `rating()`, the time a duck needs alone with no luck. Its gain follows the measured places closely (correlation 0.97) and takes far less than a second for all combinations. With the limits *Strong* from 2.2 % and *Good* from 0.5 % faster, it gives the same label as 100 test races (4 and 1.5 places) in 95 of 104 cases. The limits were chosen on this same data, so other circuits can agree less. Running test races on the server was rejected: one part took seconds of full CPU on the machine that also runs the live races.

## 2. Definition of Done

1. The Market has two tabs, **Parts** and **Circuits**, and replaces the Garage in the menu.
2. A player draws a part with a finger, sets its power, names it, prices it, and it is on sale right after *Put it on sale*. No MON, no person in between.
3. The drawn shape is the same in the editor, on the duck, in the race and in the NFT picture.
4. Another player buys it. The creator gets 85 %, DuckWek 15 %.
5. The creator can put the part on without paying.
6. My shop shows every part and circuit of the player with sales and income, and stops or restarts a sale with one signature.
7. A fourth part within 24 hours, power above the limit, a refused name or a broken drawing is refused by the server, also when the app is bypassed.
8. *Rent this circuit* opens the existing create-room screen with that circuit chosen.
9. No sample data from the design is shipped.

## 3. Feature Description

### 3.1 Market

- **Parts:** every part on sale, platform and creator: picture, name, slot, power, price, creator. A part the player already has says *Owned*. Parts taken off sale are hidden; owners keep them and can still wear them.
- **Part page:** the part on the player's own duck, power, Strong / Good / Weak per circuit, price, *Buy*. A creator's own part shows no *Buy*.
- **Circuits:** every active circuit: picture, laps, turns, length, rent, owner. The circuit page has *Rent this circuit*.
- Buying uses the existing order under the player's session. Nothing changes in how money moves.

### 3.2 Draw your part

- Slot: Wings, Tail or Bill. Two layers, *Shape* and *Detail*, one colour each out of 12, up to 12 dots each.
- Drag a dot, tap the edge to add one, *Remove dot*, *Undo*, *Surprise me*. The two points on the duck's body are fixed, so a part always looks attached.
- **How it is stored:** at most 52 bytes: 3 bytes Detail colour, 1 byte number of Shape dots, then every dot as two bytes (x, y). The Shape colour stays in the existing `color`. The fixed body points are not stored; both drawers know them.
- A drawing cannot be checked by code, so an offensive drawing can go live. After a complaint the owner stops the part with the existing `setActive(typeId, false)`; sold licences stay.

### 3.3 Power, name, price

- Each stat from −2 to +2. The sum is at most 0. The + buttons stop there; there is no error text.
- The Strong / Good / Weak list follows every press. The line under it reads "Based on the race rules", not "Tested in 100 races".
- Name: 1 to 32 plain characters, with at least one letter or digit, and without `<` `>` `&` `"` `'` `\`. The NFT picture removes those six, so a name with them would look different on chain. Names of real circuits, series and brands are refused while typing (same check as `0028`).
- A name that a part or a circuit already uses is refused while typing and again before publishing (owner decision, 2026-12-26). Upper and lower case, spaces, symbols and the lookalikes 0/o, 1/l/i and 3/e count as the same, so "TURB0 TaiI" is "Turbo Tail". Items taken off sale and items that are being published keep their name. The rule runs in the backend (`Services/Shop/MarketNames.ts`), because only the relayer and the owner can create parts and circuits on chain; the contracts do not change.
- Price: 1 to 100 USDC, permanent (`minPartPrice`, `maxPartPrice`).
- Name, power, drawing and price can never change after publishing. The screen says so before the button.

### 3.4 Publishing

The server checks everything again, counts the day's parts, stores a `create_part` row and sends one transaction. That transaction creates the part and gives the creator licence number one. The row lives in the existing `payments` table, so the existing recovery finishes it after a crash.

### 3.5 My shop

- *Ready to withdraw* and *Withdraw* use the existing withdrawal.
- One card per part (sold, earned) and per circuit (rooms, earned), with *Stop selling* / *Sell again* or *Stop renting* / *Rent out again* / *Change rent*. The design has no such buttons; they are added on the card in the same style.
- These actions need one wallet signature. The relayer sends it and pays.
- *Sold* counts licences except the creator's own.
- *Stop selling* only stops new sales. Nobody loses a part they bought.

### 3.6 Laptop

The Market follows design screen 19 (cards with a detail panel). The other new screens have no laptop design; they use the same centred column as `/play` today.

### 3.7 Market only, and the audit fixes

The audit of 2026-12-26 (3 passes and Slither) gave 16 findings. Three were accepted in `0026` and stay as they are: no order signature, one player is enough to start, no refund. Of the other 13, 12 are closed here and R6 stays open on purpose.

| # | Problem | Fix |
|---|---|---|
| R1 | A creator sells the free licence outside and DuckWek loses its 15 %. A licence sent as a "gift" stops a player from buying that part (2 findings) | D9: a licence cannot move. Only one address may move it: `market`, which is empty now. Resale can be added later by putting a resale contract there, without new part contracts |
| R2 | A wallet with code makes the relayer pay millions of gas in a signature check (4 findings) | The contracts accept normal wallet signatures only and never call the wallet's code. Nobody loses access: the backend already refuses contract wallets at sign-in. A contract wallet that has income can still call `withdraw` itself |
| R3 | The same, inside the permit of real USDC (1 finding) | The Vault gives the permit call a fixed amount of gas |
| R4 | A creator signs the same change again and again and DuckWek pays (3 findings) | A signed change that changes nothing is refused. At most 20 changes in My shop per wallet in 24 hours |
| R5 | A name can look empty, or like another name, in the NFT picture (2 findings) | §3.3, in the contracts and in the backend |
| R6 | Someone sends a player's permit first; the player must then sign again (1 finding) | Not built. The planned fix would let a permit that USDC never accepted open an expired session again, which is finding 10 of `0026`; the existing test `test_permitAndSpend_unusedPermitDoesNotReopenSession` covers it. The harm that stays is one extra signature, and no money is lost |
| R7 | Not a finding, seen during the audit: after an RPC error the relayer can publish the same part twice | A market transaction that was signed is never sent a second time. The existing recovery finds out what happened to it |

**For a later resale contract, not built now:** the holder approves the sale with a signature, so it also needs no MON. That function must exist before the deploy, because the contract cannot be changed afterwards. The resale contract must refuse the creator's free licence; it can read the creator from `partType`.

**Trust:** the owner sets `market`. That alone moves nothing: each sale also needs the approval of the holder, for that exact address.

## 4. Impacted Files

| Path | Change |
|---|---|
| `smart-contract/src/PartNFT.sol` | MODIFY: drawing, creator's free licence, signed stop / restart, power limits; §3.7 R1, R2, R4, R5 |
| `smart-contract/src/SignatureLib.sol` | [NEW] R2. Reuse check: OpenZeppelin `SignatureChecker` calls the wallet's code; `ECDSA.tryRecover` is reused inside |
| `smart-contract/src/TrackNFT.sol` | MODIFY: R2, R4, R5 (the rest of this file is in `0028`) |
| `smart-contract/src/DuckWekVault.sol` | MODIFY: R2, R3 |
| `smart-contract/src/render/SvgLib.sol` | MODIFY: `isPrintable` becomes `isName`, R5 |
| `smart-contract/test/Deploy.t.sol` | MODIFY: its two tests share environment variables and sometimes fail together; they become one test |
| `backend/app/Engine/CircuitRules.ts`, `backend/app/Http/Services/Circuit/CircuitService.ts`, `frontend/components/market/pieces.tsx` | MODIFY: one name rule for parts and circuits, and its text, R5 |
| `smart-contract/src/render/{IRender,PartRenderer}.sol` | MODIFY: draw from the stored dots |
| `smart-contract/script/Deploy.s.sol` | MODIFY: new platform power |
| `smart-contract/test/{DuckWek,AuditFixes}.t.sol` | MODIFY: new argument of `createCreatorPart`; the two tests that send a licence directly now expect a refusal or go through `market` |
| `smart-contract/test/Market.t.sol` | [NEW] §8. Reuse check: `AuditFixes.t.sol` holds only the audit findings, one test per finding |
| `backend/app/Chain/abis.ts`, `TypedData.ts`, `Relayer.ts` | MODIFY: publish and stop calls, `partDomain` |
| `backend/app/Chain/CatalogSync.ts` | MODIFY: read `drawingOf`; sync one part right after publishing |
| `backend/app/Engine/PartRules.ts` | [NEW] power, drawing and price checks, and `fitOf`. Reuse check: `Race.ts` has `rating` and is reused; nothing off chain checks a part |
| `backend/app/Models/PartType.ts`, `backend/database/migrations/*_part_drawing.ts` | MODIFY / [NEW]: column `drawing`. No new table |
| `backend/app/Models/Payment.ts`, `Repositories/Payment/PaymentRepository.ts` | MODIFY: kinds `create_part`, `create_track`, `shop_update`; count per day |
| `backend/app/Http/Services/Order/OrderService.ts` | MODIFY: `completeOrder` also finishes a `create_part` found by recovery |
| `backend/app/Http/Services/Catalog/CatalogService.ts` | MODIFY: `drawing` in the answer; `fitFor` replaced by `fitOf` |
| `backend/app/{DTOs/ShopDTO.ts}`, `backend/app/Http/{Controllers,Services,Requests}/Shop/*`, `backend/routes/shop/api.ts` | [NEW] publish, stop, My shop. Same layout as `Withdraw`. Reuse check: `Catalog` is public and read only; `Order` is for payments |
| `backend/routes/app.ts`, `backend/api-duckwek-docs.yaml` | MODIFY: mount and document `/api/shop` |
| `frontend/lib/partDrawing.ts` | [NEW] dots to bytes and back, body points per slot. Reuse check: shapes in `DuckSvg.tsx` are fixed strings |
| `frontend/components/duck/DuckSvg.tsx` | MODIFY: draw the stored dots when a part has them. This is how the part shows up on every existing screen without touching those screens |
| `frontend/components/market/{Market,PartPage,CircuitPage,DrawPart,SetPower,NamePrice,MyShop}.tsx` | [NEW] Reuse check: `Garage` in `Profile.tsx` is one flat list; its card is moved into `Market.tsx` |
| `frontend/components/play/Profile.tsx` | MODIFY: `Garage` removed; `CreateRoom` gains `initialTrackId` |
| `frontend/components/play/Shell.tsx`, `frontend/app/play/ui.tsx` | MODIFY: menu label and the new screens |
| `frontend/contexts/SessionContext.tsx`, `frontend/lib/sessionCheck.ts`, `frontend/lib/types.ts`, `frontend/http/shop/shopApi.ts` | MODIFY / [NEW]: signed shop action, its check before signing, types, API client. Reuse check: `http/catalog` is read only |

`DuckWekRace` keeps its code. All contracts are deployed again, because the Vault holds the addresses of the part and circuit contracts for good and the Race holds the Vault.

## 5. Code Shape

### 5.1 Contract

**`PartNFT.sol`**

```solidity
// Before
contract PartNFT is ERC721, ERC2981, DuckWekRoles
int8 public constant MAX_SUM = 2;
function createCreatorPart(address creator, string calldata name, uint96 price, uint8 slot, uint24 color, bytes32[] calldata keys, int8[] calldata values)
    external onlyOperator whenNotPaused returns (uint256) {
    return _createType(creator, name, price, slot, color, keys, values, false);
}
// After
contract PartNFT is ERC721, ERC2981, EIP712, DuckWekRoles          // EIP712("DuckWekPart", "1")
int8 public constant MAX_SUM = 0;                                   // D8
mapping(uint256 typeId => bytes) public drawingOf;
mapping(address => mapping(uint256 => bool)) public usedNonce;
function createCreatorPart(address creator, string calldata name, uint96 price, uint8 slot, uint24 color, bytes32[] calldata keys, int8[] calldata values, bytes calldata drawing)
    external onlyOperator whenNotPaused returns (uint256 typeId) {
    _checkDrawing(drawing);
    typeId = _createType(creator, name, price, slot, color, keys, values, false);
    drawingOf[typeId] = drawing;
    _license(creator, typeId);
}
```

```solidity
// Before, in _createType
if (values[keyIndex] > MAX_STAT) revert BadStats();
// After
if (values[keyIndex] > MAX_STAT || values[keyIndex] < -MAX_STAT) revert BadStats();
```

```solidity
// Before
function setActive(uint256 typeId, bool active) external { /* rights check and write in one body */ }
function mintLicense(address to, uint256 typeId) external returns (uint256 tokenId) { /* checks, then mints */ }
// After: same rules; the bodies move into internal functions so the new callers share them
function setActive(uint256 typeId, bool active) external { _setActive(typeId, active, msg.sender); }
function mintLicense(address to, uint256 typeId) external returns (uint256 tokenId) { /* same checks */ tokenId = _license(to, typeId); }
```

New:

```solidity
bytes32 public constant ACTIVE_TYPEHASH = keccak256("SetPartActive(address creator,uint256 typeId,bool active,uint256 nonce,uint256 deadline)");
error BadDrawing(); error Expired(); error NonceUsed(); error BadSignature();
function setActiveWithSig(address creator, uint256 typeId, bool active, uint256 nonce, uint256 deadline, bytes calldata signature) external onlyOperator; // the creator signs, the relayer pays; a part the owner stopped stays stopped
function _setActive(uint256 typeId, bool active, address actor) internal;      // rights, block and write
function _license(address to, uint256 typeId) internal returns (uint256);      // mints one licence
function _checkDrawing(bytes calldata drawing) internal pure;                  // 1-12 Shape dots, 0-12 Detail dots, exact length
```

**`IRender.PartView`** gains `bytes drawing`. **`PartRenderer._art`** draws `_drawn(...)` when `drawing` is not empty and the old fixed shape when it is; platform parts keep today's picture.

**`Deploy.s.sol`**, platform power:

```solidity
// Before                                     // After
Layangan Wings  _statValues( 2, 0, -1)        _statValues( 2, -2, 0)
Turbo Tail      _statValues( 1, 1,  0)        _statValues(-1, -1, 2)
Iron Bill       _statValues(-1, 1,  2)        _statValues(-2,  1, 1)
```

| Part | Kali Code Sprint, before → after | Merapi Ring, before → after |
|---|---|---|
| Layangan Wings | +0.3 → −1.4 places | +3.8 → **+5.0** |
| Turbo Tail | +4.6 → **+2.0** | +5.7 → **+2.5** |
| Iron Bill | +6.5 → **+2.0** | +5.4 → −2.6 |

### 5.2 Backend

```typescript
// Models/Payment.ts
// Before
export type PaymentKind = 'create_room' | 'join_room' | 'buy_part' | 'withdraw' | 'faucet'
// After
export type PaymentKind = 'create_room' | 'join_room' | 'buy_part' | 'withdraw' | 'faucet' | 'create_part' | 'create_track' | 'shop_update'

// Services/Catalog/CatalogService.ts
// Before
export const fitFor = (part, profile): number                       // simple weights
fit: { [slug]: part.fit?.[slug] ?? fitFor(part, track.profile) }
// After: fitFor deleted
fit: { [slug]: fitOf(part, track) }
drawing: part.drawing                                               // PublicPart gains `drawing: string`

// Chain/CatalogSync.ts
// Before
async function syncParts(): Promise<number>                         // the row is built inside the loop
// After
export async function syncPart(typeId: number): Promise<void>       // one part, also reads drawingOf
async function syncParts(): Promise<number>                         // calls syncPart for every id

// Services/Order/OrderService.ts · completeOrder, one new line
if (payment.kind === 'create_part') return void (await shopService.completePublish(payment, transaction))
```

New:

```typescript
// Engine/PartRules.ts
export type PartProblem = 'stats' | 'drawing' | 'price' | 'name'
export function partProblem(part: PartInput): PartProblem | null     // first broken rule of §3.2 and §3.3
export function fitOf(part: PartStats, track: { segments: string; profile: Profile; laps: number }): 1 | 2 | 3 // average gain of rating() over the three duck types: 3 from 2.2 %, 2 from 0.5 %

// Repositories/Payment/PaymentRepository.ts
publishedSince(payer: string, kind: PaymentKind, windowMs: number): Promise<number> // pending and confirmed rows; a failed one does not use up the day

// Chain/Relayer.ts
createCreatorPart(part: CreatePartArg, onSigned: OnSigned): Promise<TxResult>
setPartActive(action: PartActiveArg, signature: Hex, onSigned: OnSigned): Promise<TxResult>

// Services/Shop/ShopService.ts
check(part: PartInput): Promise<{ problem: PartProblem | null; fit: Record<string, 1 | 2 | 3> }> // for the power and name screens
publish(input: PublishPartDTO): Promise<{ tx: Hex; typeId: number }>  // one at a time per wallet, rules, daily limit, mint
completePublish(payment: Payment, transaction: TxResult): Promise<{ typeId: number }> // reads the events, stores part and licence; safe to run twice
prepareAction(input: ShopActionDTO): Promise<{ typedData }>           // stop, restart, change rent
submitAction(input: SignedShopActionDTO): Promise<{ tx: Hex }>        // checks the signature, sends
mine(creator: Address): Promise<{ parts: ShopPart[]; circuits: ShopCircuit[] }> // sales and income
```

Routes: `POST /api/shop/check`, `POST /api/shop/parts`, `POST /api/shop/actions/prepare`, `POST /api/shop/actions/submit`, `GET /api/shop/mine`. All need a signed-in player. Publishing needs no extra signature: the session already proves the wallet, and a part can only earn for its creator.

### 5.3 Frontend

```typescript
// components/duck/DuckSvg.tsx
// Before
export interface PartArt { slot; color }
const art = part ?? (partSlot && partColor ? { slot: partSlot, color: partColor } : registry…)
// After
export interface PartArt { slot; color; drawing?: string }
const art = part ?? registered part ?? (partSlot && partColor ? {…} : null)   // the registry knows the drawing, so it comes first

// components/play/Profile.tsx
// Before
export function CreateRoom({ onCreate, busy })
// After
export function CreateRoom({ onCreate, busy, initialTrackId }: { …; initialTrackId?: number })

// app/play/ui.tsx · Screen
// Before: … | 'garage' | …
// After:  … | 'market' | 'part' | 'circuitPage' | 'drawPart' | 'setPower' | 'namePrice' | 'shop' | …

// lib/partDrawing.ts, new
export interface PartDrawing { shape: Dot[]; detail: Dot[]; detailColor: string }
export function encodeDrawing(drawing: PartDrawing): Hex
export function decodeDrawing(hex: Hex): PartDrawing
export function drawingPoints(slot: PartSlot, drawing: PartDrawing): { shape: string; detail: string } // for the duck
```

### 5.4 Market only and audit fixes

```solidity
// SignatureLib.sol, new
library SignatureLib {
    function isSignedBy(address signer, bytes32 digest, bytes calldata signature) internal pure returns (bool) {
        (address recovered, ECDSA.RecoverError recoverError,) = ECDSA.tryRecover(digest, signature);

        return recoverError == ECDSA.RecoverError.NoError && recovered == signer;
    }
}

// Before, in PartNFT, TrackNFT (three places) and DuckWekVault.withdrawWithSig
if (!SignatureChecker.isValidSignatureNow(signer, digest, signature)) revert BadSignature();
// After
if (!SignatureLib.isSignedBy(signer, digest, signature)) revert BadSignature();
```

```solidity
// PartNFT.sol, new
address public market;                                                      // empty until a resale contract exists
bytes32 public constant APPROVE_TYPEHASH = keccak256("ApproveMarket(address holder,uint256 tokenId,address market,uint256 nonce,uint256 deadline)");
event MarketSet(address market);
error MarketOnly(); error Unchanged();
function setMarket(address market_) external onlyOwner;
function approveMarketWithSig(address holder, uint256 tokenId, uint256 nonce, uint256 deadline, bytes calldata signature) external onlyOperator; // the holder signs, the relayer pays; refused while market is empty
function _useSignature(address signer, uint256 nonce, uint256 deadline, bytes32 structHash, bytes calldata signature) internal; // same as in TrackNFT; setActiveWithSig uses it too

// PartNFT._update, new first line. A mint has no holder yet, so it passes
if (_ownerOf(tokenId) != address(0) && msg.sender != market) revert MarketOnly();

// PartNFT.setActiveWithSig and TrackNFT.setActiveWithSig / setRentWithSig, new line before the write
if (part.active == active) revert Unchanged();
```

`Unchanged` is only in the signed functions. The owner must still be able to call `setActive(id, false)` on a part its creator already stopped, because that call also blocks it.

```solidity
// PartNFT._createType and TrackNFT._create
// Before
if (!SvgLib.isPrintable(name)) revert BadName();
// After: 0x20 to 0x7e, none of the six characters that clean() removes, at least one letter or digit
if (!SvgLib.isName(name)) revert BadName();
```

```solidity
// DuckWekVault.permitAndSpend
// Before
try IERC20Permit(address(usdc)).permit(…)
// After
uint256 public constant PERMIT_GAS = 200_000;
try IERC20Permit(address(usdc)).permit{gas: PERMIT_GAS}(…)
```

```typescript
// Engine/CircuitRules.ts, new; replaces the two copies of PRINTABLE_NAME
export const NAME_PATTERN = /^(?=.*[A-Za-z0-9])(?!.*[<>&"'\\])[\x20-\x7e]{1,32}$/

// Services/Shop/ShopService.ts · submitAction, new checks before the row is written
const MAX_CHANGES_PER_DAY = 20                                      // counted with the existing publishedSince(owner, 'shop_update', DAY_MS)
// one change at a time per wallet; a change to the present value is refused

// Chain/Relayer.ts · write
// Before
options: { extraGas?: bigint; onSigned?: OnSigned }
// After: with sendsOnce, an error after signing becomes UnknownOutcomeError instead of a second attempt
options: { extraGas?: bigint; onSigned?: OnSigned; sendsOnce?: boolean } // set by createCreatorPart, createCreatorTrack, setPartActive, setTrackActive, setTrackRent
```

**Deleted:** the imports of `SignatureChecker`, `SvgLib.isPrintable`, both `PRINTABLE_NAME`.

Measured: a permit of the real USDC on Monad mainnet is estimated at 148,580 gas as a transaction of its own, 21,000 base gas included.

**Call flow, publish:** draw → power (`/check`) → name and price → `POST /shop/parts` → Joi → `partProblem` → daily limit → `payments` row `create_part` → `relayer.createCreatorPart` → `completePublish` → part in the Market and in My Duck.

**Call flow, stop:** My shop → `/actions/prepare` → the app checks what it is about to sign → wallet signs → `/actions/submit` → relayer → card says *Stopped*.

**Deleted:** `Garage` in `Profile.tsx`, `fitFor`.

`UNVERIFIED`: gas of `setActiveWithSig` (§8 step 5); contract size of `PartNFT` with the signature code, 11,596 of 24,576 bytes before it (§8 step 1); dragging on a real phone (§8 step 6).

## 6. UI/UX Changes (Lo-Fi)

```
 Market                Draw your part        Set the power         Name and price       My shop
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐ ┌──────────────────┐
│[Parts] Circuits  │  │ Wings Tail Bill  │  │      duck        │  │   NFT picture    │ │ 6.20 USDC  [Get] │
│ My shop · 2      │  │   duck + dots    │  │ Speed   -  +2 +  │  │ Name  [        ] │ │ ┌──────────────┐ │
│ ┌──────┐┌──────┐ │  │ [Shape] Detail   │  │ Weight  -  -2 +  │  │ Price  -  3.00 + │ │ │ Sold 2, 5.10 │ │
│ │ part ││ part │ │  │ 12 colours       │  │ Boost   -   0 +  │  │ You get    2.55  │ │ │ [Stop sell.] │ │
│ │ 1.00 ││ 3.00 │ │  │ Undo Remove Any  │  │ Circuit A Strong │  │ DuckWek    0.45  │ │ └──────────────┘ │
│ └──────┘└──────┘ │  │                  │  │ Circuit B Weak   │  │ Cannot change    │ │                  │
│ [Make a part]    │  │ [Next]           │  │ [Next]           │  │ [Put it on sale] │ │ [Part] [Circuit] │
└──────────────────┘  └──────────────────┘  └──────────────────┘  └──────────────────┘ └──────────────────┘
```

Menu: Home · My Duck · **Market**. Exact look: `screens/01–03, 05–09, 11–12, 19` of the design export. The button *Get parts in the Garage* on My Duck opens the Market; its text becomes *Get parts in the Market*, because the Garage no longer exists.

## 7. Flowchart

```mermaid
flowchart TD
  D[Draw] --> P[Power] --> N[Name and price] --> S{Server checks}
  S -->|refused, with the reason| N
  S -->|passes| R[Relayer creates the part and the creator's licence]
  R --> M[Market] --> B[Another player buys] --> E[85 % to the creator]
  E --> W[My shop: withdraw]
  M --> X[My shop: stop selling, one signature, relayer pays]
  B --> K[The licence stays in the buyer's wallet, it cannot be sent]
```

## 8. Verification Plan

1. `Market.t.sol`: the drawing appears in `tokenURI`; the creator holds licence one and the first buyer gets the next; broken drawings and power outside the limits revert; a foreign, old or used signature is refused; a part the owner stopped cannot be restarted by signature. All existing tests pass. Contract size is printed.
2. Backend tests: `partProblem` for every rule; a fourth part within 24 hours, also with two requests at the same moment; `fitOf` equals 100 test races in at least 90 % of the cases on the two platform circuits.
3. Recovery test: the server stops between sending and storing; the part and the licence are there after the restart, once.
4. Same drawing, three pictures (editor, duck, NFT) compared by eye for each slot.
5. Testnet end to end, on staging: draw → publish → creator wears it without paying → second wallet buys → 85 % arrives → withdraw → stop → buying is refused → restart. All with wallets that hold 0 MON. Records the gas.
6. A real phone: drawing a part with a finger, without help. Screens compared with the design at 390 and 1440 px.
7. Home, My Duck, join and race are opened before and after and look the same, apart from the menu label, the button text of §6 and the drawn parts.
8. `Market.t.sol`, R1: sending a licence is refused for the holder, for an approved wallet and for the creator's free one. With a test resale contract in `market`: it moves a licence only after the holder's signature; the new holder can race with it; a foreign, old or used signature is refused.
9. `Market.t.sol`, R2, R4, R5: a wallet with code that burns gas costs no more than a normal one, in all five signed functions; a wallet with EIP-7702 code can still sign; the same value twice is refused; the owner can still block a part that is already stopped; each of the six characters and a name of spaces are refused.
10. R3: the permit against the real USDC code on a fork of Monad mainnet, read only, records the gas; a payer that burns gas is cut off.
11. Backend: change 21 within 24 hours is refused; an RPC error after signing sends no second transaction, and the recovery finishes the part once. Then Slither again, and an audit pass over the changed lines.

## 9. Open Questions

None.

---

## As built

Differences from the sections above, found while the code was written:

| Plan or design | Code | Why |
|---|---|---|
| Screens in `Market`, `PartPage`, `CircuitPage`, `DrawPart`, `SetPower`, `NamePrice`, `MyShop` | Also `MarketScreens.tsx` (which screen is open, and the draft), `pieces.tsx` (shared cards), `useShopCheck.ts`, `rent.ts` | The same code was needed in more than one screen |
| Design: *Best part here* | *Strong here: …*, at most 3 parts | More than one part can have the best label |
| Design: creator shown by duck name | Creator shown by shortened address | The catalog API returns the address only |
| Not covered | *Not enough USDC · costs N*, disabled, when the balance is below the part price | Without it the player saw the raw contract error |

The draft of a part or a circuit is kept while the player moves between Market screens and is lost when they leave the Market.

`POST /shop/check` returns `nameProblem` (`reserved`, `taken` or null) instead of `isNameFree`, so the screen can say which rule was broken.

**Checked in a browser** (390 x 844, 360 x 640 and 1440 x 980): the production build, the real services with in-memory storage, and the contracts on a local chain. Draw, set power, price, sell, wear, stop, sell again, buy, buy part number 0, and buy without money all pass. Not checked there: PostgreSQL, the public testnet and a real phone.

**Audit fixes (§3.7), built on 2026-12-27.** 146 contract tests pass, and so do all local backend tests and both browser scenarios. Slither reports no vulnerability; its two notes are the missing zero check in `setMarket`, which is intended (zero closes the market), and the complexity of `_createType`. On a fork of Monad mainnet, a wallet that burns gas in the real USDC permit is cut off at 192,681 gas.

**Found by the review of the changed lines, fixed:** every part was stored with payment nonce 0, and the database allows a wallet and nonce once, so a wallet could publish only one part, ever; the test repository now has the same rule. Buying a part is sent once too (R7), because an RPC error after sending took the money and marked the purchase as failed. Changes in My shop stop when the relayer is low on MON, as publishing does.

**Open, outside this plan:** creating a room, joining and withdrawing still have the RPC error case above.

**Testnet contracts, deployed 2026-12-27** with the owner key `0x5617…CAE4` through the Alchemy RPC. `CheckDeploy` OK, all eight verified on MonadVision and Monadscan. They replace the addresses of `0026` C5. MockUSDC stays `0x13c1E35Da2A4fD71Bc04EB06B67c8a2D49239eFb` and accepts welcome mints from the new Vault only. The staging rows of the old contracts are copied to the schema `archive_20261227` and then cleared; players and their ducks stay.

| Contract | Address |
|---|---|
| TrackNFT | `0x8678d7308D9DB1123Fa2b9D3b688aDA78273B6CA` |
| PartNFT | `0xCa74dd84B90d2611c5A293D09190B0685d1CB984` |
| Badge | `0xb5C4749270f7b53cF9DCa9F285990aA20712610d` |
| DuckWekVault | `0x5d7b1942F6f874cc0ec5564Ef00e4d36Ad223223` |
| DuckWekRace | `0xEd63431Def8fC38F1eC2083d513443CaE4Fa3556` |
| PartRenderer | `0x6Cce41b08A509D92bc71eD062428B9200A5940Ae` |
| TrackRenderer | `0xfF4359cf2f2E8946Ff14ebFE1354A3B07813766d` |
| BadgeRenderer | `0x442846097454823523bd7946Da9D3d9DEEB6CA25` |
