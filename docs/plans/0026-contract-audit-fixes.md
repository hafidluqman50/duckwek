# Audit Fixes: Contracts, Relayer, Backend and Frontend

| | |
|---|---|
| **Version** | 2.7 |
| **Status** | Draft — awaiting owner approval |
| **Date Created** | 2026-12-14 |
| **Last Updated** | 2026-12-27 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-14 | Initial draft from the Pashov `solidity-auditor` round 1 and its re-check against plan 0013 |
| 1.1 | 2026-12-14 | §3 item C, §4, §5 (C1), §7, §8 step 3, §9 Q1: owner decided C1 with an owner-settable `minPlayers` (storage variable with setter and getter, default 1) instead of a constant; no constructor parameter |
| 1.2 | 2026-12-14 | §3 new item F, §4, §5 (F), §7, §8 step 5, §9: owner decided a part price range of 1 to 100 USDC, owner-settable (storage with getter and setter), checked at part creation |
| 1.3 | 2026-12-25 | Title and all sections: added round 2 (Pashov 3 passes + Slither, 16 findings). New §1.1 findings table. §3: C1 now counts paid players, not the `players` argument; D recommends D2; new items G to P. §4 to §9: files, code, backend and UI changes, flowchart, tests and questions for the new items |
| 1.4 | 2026-12-25 | §3 item N: owner decided that track and part names are text only |
| 1.5 | 2026-12-25 | §1.1, §3, §4, §5 item L: the owner wants the Vault protected too, so the withdrawal minimum is also in `withdrawWithSig`. §5 prototype count, §8 step 14: updated to match |
| 2.0 | 2026-12-25 | All sections: plan 0027 is merged into this file as Part B, so every audit fix is in one plan. Owner said "execute" on 2026-12-25; staging first. Part A §3 and §9: the open decisions follow the recommendations (C1 on paid players, D2, F on both kinds of part, O2, P1). New Part C: decisions, changes against v1.5 and 0027 v1.0, environments, staging rollout |
| 2.1 | 2026-12-25 | §3, §5, §7 and §8 step 9, item G: the join gas limit is an argument of `joinBatch` instead of the constant `JOIN_GAS`, after a measurement on testnet. C2: three rows added. C3: database facts corrected. C4: status per step. New C5: test results and new testnet addresses |
| 2.2 | 2026-12-25 | C5: the contracts are also verified through the Monad verification API (monskills), which the owner wants for every deploy; testnet deploys use the Alchemy RPC |
| 2.3 | 2026-12-26 | C3: the staging database was suspended, not deleted, and works again. C4: steps 3, 4 and 5 are done. C5: staging API and `test/e2e/` results |
| 2.4 | 2026-12-26 | C5: the "Create room" screen scrolls and keeps its button visible; a third track in the catalog pushed the button below the screen |
| 2.5 | 2026-12-26 | C5: the room name on the "Create room" screen starts empty with the placeholder "Name your room" |
| 2.6 | 2026-12-26 | C5: the "Create room" button reads "Name your room first" while the name is empty |
| 2.7 | 2026-12-27 | New C6: after an RPC error, creating a room, joining and withdrawing look for the receipt instead of sending again (owner approved) |

# Part A: Contracts

## 1. Problem Statement

A Pashov `solidity-auditor` round (12 agents, 1 pass) reported 10 findings on the v1.1 contracts. Re-checked against the code, plan 0013 and the existing tests:

- 2 are false positives: #4 permit front-run (plan 0013 G12 and `test_permitAndSpend_frontRunPermitDoesNotBlockOrder` cover it, and the backend deadline is `now + duration`), #5 inactive part equippable (plan 0013 D10: sold licences stay valid).
- 4 are decisions already taken in plan 0013 and are **not** changed here: #3 seed input (§4.1 residual trust), #7 unsigned order (F1, accepted by D7), #9 `createCreatorPart` without creator signature (plan §6, "after review"), #10 unbounded rent (D4).
- 4 are real and small: #1, #2, #6, #8. They are items A to D.

### 1.1 Round 2 (2026-12-25)

Three passes of the same auditor (12 agents each) plus Slither, on commit `79b9e63`: 16 findings. "Proof" says how each one was checked.

| # | Finding | Code | Proof | Item |
|---|---|---|---|---|
| 1 | One player whose wallet runs code (EIP-7702 or contract) burns the gas of a join batch, so the other joins fail | `DuckWekRace.joinBatch` | Test on a Monad mainnet fork, real USDC, 28M gas: 20 joins pass (3.98M gas); with 1 attacker among the 20, nobody joins | G |
| 2 | Many wallets use one part licence in the same room | `DuckWekVault._checkLoadout` | Test | D |
| 3 | A part creator turns a part on again after the owner turned it off | `PartNFT.setActive` | Test | H |
| 4 | A track holder turns a track on again after the owner turned it off | `TrackNFT.setActive` | Test | H |
| 5 | A host who races alone earns a podium title | `DuckWekRace.start` | Test, with `players = 2` and one paid wallet | C |
| 6 | The old treasury keeps platform income after `setTreasury` | `DuckWekVault._split` | Test: 850,000 of 1,000,000 goes to the old treasury | B |
| 7 | Each title stores the room number as its room key | `DuckWekRace.finalize` | Test | A |
| 8 | A wallet without USDC repeats a failed join; the relayer pays about 190,000 gas each time | `DuckWekRace.joinBatch`, `OrderService.joinRoom` | Test (contract); code read (backend has no balance check) | K |
| 9 | The chain records bots as paid players | `DuckWekRace.start`, `RaceService.go` | Test on the prototype; code read (backend) | I |
| 10 | A permit that USDC never accepted opens an expired session again (operator only, limited by the remaining allowance) | `DuckWekVault._adoptConsumedPermit` | Test | J |
| 11 | The operator key can spend every open session | `DuckWekVault._spend` | Test | None: accepted by D7 |
| 12 | Players get no refund when a room never starts | `DuckWekVault._spend` | Test: half a ticket is withdrawn before the start | P |
| 13 | A track holder raises the rent and the host pays more than the page showed | `OrderService.createRoom`, `CatalogSync` | Test (contract); code read (page price is up to 5 minutes old) | M |
| 14 | A withdrawal of 0 USDC makes the relayer pay about 39,000 gas or more, without limit | `DuckWekVault.withdrawWithSig`, `WithdrawService.submit` | Test (contract); code read (`submit` has no amount check) | L |
| 15 | A character such as U+FFFE in a track name breaks the title picture of every winner on that track | `TrackNFT._create` | Agent test with an XML parser | N |
| 16 | A rent of 0 gives rooms and titles for free while the relayer pays the gas | `TrackNFT.setRent`, `_create` | Test | O |

Findings 8, 13 and 14 are fixed in the backend (14 also gets a second check in the Vault). Finding 1 gets a partial backend protection too. These changes help the contracts that are live now and need no redeploy. The other fixes need the redeploy.

Slither: 0 results on the committed code. With the 41 `slither-disable` lines removed: 35 results (6 High). One High is finding 11. The other five are `encode-packed-collision` in the SVG renderers; no attack was found.

Contracts are immutable (AGENTS.md §1.8). Every contract fix below ships through the redeploy that the owner has allowed. No proxy.

## 2. Definition of Done

1. Each item the owner approves in §3 is implemented. Each contract item has a Foundry test, and each backend item has a test in `backend/test/`, that fails before the change and passes after.
2. `forge test` passes in full (no skipped or deleted test). One existing assertion changes with item I (§8 step 8).
3. `./script/export-abi.sh` is run if any ABI changed.
4. Plan 0013 §4.1 matches the code (item E).
5. Nothing is deployed by this plan. The redeploy is a separate step: it needs the owner key `0x5617…` and the owner's explicit go (memory: deployer must be the owner; stop and ask if the key is missing).

## 3. Feature Description — items and owner decisions

Each item names the exact change. Items marked **DECISION** are not decided here (AGENTS.md §6: ask the owner).

| ID | Audit # | Change | Recommendation |
|---|---|---|---|
| A | 1 | `DuckWekRace.finalize` passes the real room key to `Badge.award` instead of `bytes32(roomId)`. | Do it. One line, no behaviour risk. |
| B | 8 | `DuckWekVault._split` credits the whole price to `treasury` when the track or part is a platform item, instead of comparing `owner_ == treasury`. After `setTreasury`, the old treasury stops earning platform revenue. | Do it. |
| C | 2 | **DECIDED (owner): C1, settable.** A one-player room can finalize with a podium and earn "First Time Winner". The backend has no minimum-player check (grep of `RaceService` and `RoomService` found none). **Changed in 1.3 (owner to confirm):** `start` checks the paid count (`room.players`), not the `players` argument. The backend always sends at least 2, because it adds bots, so a check on the argument would never stop a solo host. `minPlayers` is a storage variable with a getter and an owner-only setter, default `1` (testing on the testnet frontend works with one wallet). The owner raises it to `2` when the title gap should close. | Done as decided. With the default `1` the gap stays open until the owner calls `setMinPlayers(2)`. |
| D | 6; round 2 #2 | **DECISION.** One licence can equip several wallets in one room (the licence is transferable and checked only at join). Plan 0013 D11 leaves resale to Q4. Options: D1 no change until Q4 is decided; D2 lock licence use per room. | D2 (changed in 1.3). The lock is per room and does not stop a transfer or a resale, so it does not pre-empt Q4. Cost: one extra storage write for each join with a part. |
| E | doc | Plan 0013 §4.1 says the operator "cannot set any price". The code lets the operator create a creator part at any price and spend orders inside a live session (D7). Reword the table to match. | Do it. Doc only. |
| F | owner request, from audit #10 and #9 | **DECIDED (owner).** `PartNFT._createType` rejects a part price outside `[minPartPrice, maxPartPrice]`. Defaults: min 1 USDC (`1_000_000`), max 100 USDC (`100_000_000`). Both are storage variables with getters and an owner-only setter, so the owner can later raise the max to 1000 USDC without a redeploy. The check runs at creation only; parts that already exist keep their price. The same path covers platform and creator parts (owner to confirm). | Done as decided. Rent bounds (`setRent`, `createCreatorTrack`) are NOT decided here; see item O. |
| G | round 2 #1 | `joinBatch` gives each join a gas limit (argument `joinGas`, changed in 2.1) and reverts when too little gas remains. The backend sends a payer whose wallet has code in its own transaction. | Do both. The backend part protects the live contracts now, but a wallet can add code after the check; only the contract part closes the gap. |
| H | round 2 #3, #4 | `TrackNFT` and `PartNFT` get a `blocked` flag that only the owner writes. While it is set, the holder or creator cannot activate the item. When the owner activates the item, the block ends. | Do it. Plan 0013 §4.1 gives moderation to the owner. |
| I | round 2 #9 | `start` keeps `room.players` as the paid count. The `players` argument stays the field size (with bots) in the seed and the `Started` event, and it cannot be below the paid count. | Do it. No ABI change to `start`. |
| J | round 2 #10 | `_adoptConsumedPermit` accepts a permit only when the current USDC allowance equals the permit value. | Do it. The front-run protection (G12) stays: a permit that a third party submitted sets exactly that allowance. |
| K | round 2 #8 | Backend: read the USDC balance before a join enters the batch. | Do it. No contract change: an on-chain check would still cost the relayer a transaction. |
| L | round 2 #14 | Backend and Vault: `WithdrawService` and `DuckWekVault.withdrawWithSig` both reject a gasless withdrawal below a minimum. Smaller amounts stay available through `withdraw` on chain. | Do both. The backend part protects the live Vault now; the Vault part ships with the redeploy. The minimum is an owner choice; the plan uses 0.01 USDC. |
| M | round 2 #13 | The page sends the rent it showed. The backend refuses the order when the chain price is higher and refreshes the catalog price. The button shows two decimals (today a rent of 1.40 shows as "1 USDC"). | Do it. D4 stays: the creator still sets any rent. |
| N | round 2 #15 | **DECIDED (owner): text only.** Track and part names accept only printable ASCII (`0x20` to `0x7e`). | Done as decided. No accents, emoji or non-Latin letters in names. |
| O | round 2 #16 | **DECISION.** Minimum creator rent. O1: no change (D4: the rent is free to set). O2: owner-settable `minRent`, default 0.10 USDC. It applies when a track is created and at `setRent`. | O2. 0.10 USDC equals the ticket price, so the host pays at least what a player pays. This changes D4. |
| P | round 2 #12 | **DECISION.** Refund for a room that never starts. P1: no change (out of scope until now). P2: hold room income until `start` and let payers claim it back after a deadline. | P1 in this plan. P2 changes the money flow of the Vault and needs its own plan. |

Out of scope, recorded as leads, no code change: welcome mint on MockUSDC, `Deploy.s.sol` leaves `pendingOwner` until `acceptOwnership`, stat budget without a lower bound (the engine reads three stats today, so there is no gain).

Round 2 also listed 52 leads that are not proven attacks. They are in `.solidity-auditor/runs/20261225-114023/full-report.md` (local, not committed).

## 4. Impacted Files

| File | Change | Item |
|---|---|---|
| `smart-contract/src/PartNFT.sol` | MODIFY `_createType`; add `minPartPrice`, `maxPartPrice`, `setPartPriceRange`, `PartPriceRangeSet`, `PriceOutOfRange` (F); MODIFY `setActive`, add `blocked` (H); name check (N) | F, H, N |
| `smart-contract/src/TrackNFT.sol` | MODIFY `setActive`, add `blocked` (H); MODIFY `_create` (N, O) and `setRent`, add `minRent`, `setMinRent` (O) | H, N, O |
| `smart-contract/src/render/SvgLib.sol` | ADD `isPrintable` | N |
| `smart-contract/src/DuckWekRace.sol` | MODIFY `finalize` (A); MODIFY `start`; add `minPlayers`, `setMinPlayers`, `MinPlayersSet`, `TooFewPlayers` (C1); keep the paid count (I); MODIFY `joinBatch`, add `JOIN_GAS`, `NotEnoughGas` (G) | A, C, G, I |
| `smart-contract/src/DuckWekVault.sol` | MODIFY `_split` and its three callers (B); MODIFY `_checkLoadout`, add `licenseUsed`, `LicenseInUse` (D2); MODIFY `_adoptConsumedPermit` (J); MODIFY `withdrawWithSig`, add `MIN_GASLESS_WITHDRAWAL`, `WithdrawalTooSmall` (L) | B, D, J, L |
| `smart-contract/test/DuckWekRace.t.sol` | ADD tests; change one assertion in `test_start_fixesStartBlock_seed_commitsParticipants` (I) | A, C, G, I |
| `smart-contract/test/DuckWek.t.sol` | ADD tests | B, D, F, H, J, L, N, O |
| `docs/plans/0013-mvp-v1.1-contracts.md` | MODIFY §4.1 table and, with O2, D4; version bump + changelog row | E, O |
| `backend/app/Chain/abis.ts`, `frontend/lib/abi/*` | Regenerated by `export-abi.sh` (new getters, setters, events, errors) | C, D, F, G, H, I, L, O |
| `backend/app/Chain/JoinBatcher.ts` | MODIFY `submit` and `flush`; add `send` | G |
| `backend/app/Chain/Prices.ts` | ADD `spendableUsdc` | K |
| `backend/app/Http/Services/Profile/ProfileService.ts` | MODIFY `balances` to use `spendableUsdc` | K |
| `backend/app/Http/Services/Order/OrderService.ts` | MODIFY `joinRoom` (K) and `createRoom` (M) | K, M |
| `backend/app/Http/Services/Withdraw/WithdrawService.ts` | MODIFY `prepare` and `submit` | L |
| `backend/app/Interfaces/ICreateOrder.ts`, `backend/app/DTOs/OrderCreateDTO.ts`, `backend/app/Http/Requests/Order/OrderCreateRequest.ts` | ADD `shownPrice` | M |
| `frontend/http/orders/ordersApi.ts`, `frontend/app/play/ui.tsx`, `frontend/components/play/Profile.tsx` | Send `shownPrice`; two decimals on the button | M |
| `backend/test/session/` | ADD tests | G, K, L, M |

No `[NEW]` source file. Reuse check: no new contract, table, interface or abstraction; every change edits an existing file. `SvgLib.isPrintable` is new because `SvgLib.clean` removes characters at display time and cannot refuse a name. `spendableUsdc` is the balance read that `ProfileService.balances` already has, moved so that `OrderService` can use it. The new tests extend the existing test files.

## 5. Code Shape

**Checked on a prototype (2026-12-25).** All contract changes below, with D2 and O2, were built together in a scratch copy outside this repository. 108 of the 109 existing tests pass. The one failure is the assertion that item I changes on purpose. 8 new tests for A, B, C, D2, H, I, J, L, N and O pass, and Slither reports one style note and no vulnerability. The setters and range limits of C and F have no test yet. Backend and frontend code is `UNVERIFIED` until its tests run.

**A — `DuckWekRace.finalize`** (the local `roomKey` already exists in the function)

```solidity
// Before
badge.award(podiumPlayer, bytes32(roomId), uint64(roomId), uint16(place + 1), room.trackId, _title(place));
// After
badge.award(podiumPlayer, roomKey, uint64(roomId), uint16(place + 1), room.trackId, _title(place));
```

**B — `DuckWekVault._split`** (the `platform` fields are confirmed by the prototype)

```solidity
// Before
function _split(address owner_, uint256 price, uint16 ownerBps, uint8 kind) internal {
    if (owner_ == treasury) return _credit(treasury, price, kind);
    ...
}
// After
function _split(address owner_, bool platform, uint256 price, uint16 ownerBps, uint8 kind) internal {
    if (platform || owner_ == treasury) return _credit(treasury, price, kind);
    ...
}
```

Callers: `CREATE_ROOM` passes `tracks.track(order.ref).platform`; `JOIN_ROOM` passes `tracks.track(room.trackId).platform`; `BUY_PART` passes `partType.platform`. `owner_ == treasury` stays, so a creator who is the treasury still gets 100% as today.

**C1 — `DuckWekRace.start`** (owner-settable, default 1)

```solidity
uint16 public minPlayers = 1;                         // New: getter is the public variable
event MinPlayersSet(uint16 minPlayers);               // New
error TooFewPlayers(uint16 paidPlayers);              // New
error InvalidMinPlayers();                            // New

// New: owner-only setter, same pattern as setOperator in DuckWekRoles
function setMinPlayers(uint16 value) external onlyOwner {
    if (value == 0) revert InvalidMinPlayers();
    minPlayers = value;
    emit MinPlayersSet(value);
}

// start(): add as the first check after the status check
uint16 paidPlayers = room.players;                    // host + paid joins, bots excluded
if (paidPlayers < minPlayers) revert TooFewPlayers(paidPlayers);
```

Cost: one extra storage read per `start`, not measured. The count comes from `createRoom` and `joinBatch`, so the operator cannot raise it with an argument.

**F — `PartNFT._createType`** (owner-settable range, checked at creation)

```solidity
uint96 public minPartPrice = 1_000_000;      // New: 1 USDC (6 decimals, MockUSDC.decimals() == 6)
uint96 public maxPartPrice = 100_000_000;    // New: 100 USDC
event PartPriceRangeSet(uint96 min, uint96 max);   // New
error PriceOutOfRange(uint96 price);               // New
error InvalidPriceRange();                         // New

// New: owner-only setter, same pattern as setJoinPrice in DuckWekVault
function setPartPriceRange(uint96 min_, uint96 max_) external onlyOwner {
    if (min_ == 0 || min_ > max_) revert InvalidPriceRange();
    minPartPrice = min_;
    maxPartPrice = max_;
    emit PartPriceRangeSet(min_, max_);
}

// _createType(): add after the slot check
if (price < minPartPrice || price > maxPartPrice) revert PriceOutOfRange(price);
```

Existing tests and `Deploy.s.sol` price parts at exactly `1_000_000` (`ONE` / `ONE_USDC`), which equals the minimum, so they pass unchanged (confirmed on the prototype). A part above the session cap (5 USDC per plan 0013 F2) cannot be bought inside a default session until the sign-in limit allows it; this is existing behaviour of `_checkSession`, not changed here.

**D2 — `DuckWekVault._checkLoadout`** (only if the owner picks D2)

```solidity
mapping(bytes32 => mapping(uint256 => bool)) public licenseUsed;   // New: roomKey => licence token => used
error LicenseInUse(uint256 licenseId);                             // New

// Before
function _checkLoadout(address payer, Loadout calldata loadout) internal view {
    ...
    if (parts.licenseOf(payer, typeId) == 0) revert NoLicense(slot, typeId);
// After (both callers pass order.roomKey)
function _checkLoadout(bytes32 roomKey, address payer, Loadout calldata loadout) internal {
    ...
    uint256 licenseId = parts.licenseOf(payer, typeId);
    if (licenseId == 0) revert NoLicense(slot, typeId);

    if (licenseUsed[roomKey][licenseId]) revert LicenseInUse(licenseId);

    licenseUsed[roomKey][licenseId] = true;
```

**G — `DuckWekRace.joinBatch` and `JoinBatcher`**

```solidity
error NotEnoughGas();                         // New

// New last argument: joinBatch(roomId, orders, permits, uint256 joinGas)

// Before
try this.chargeSelf(order, permits[orderIndex]) {
// After
if (gasleft() < joinGas + joinGas / 32) revert NotEnoughGas();

try this.chargeSelf{gas: joinGas}(order, permits[orderIndex]) {
```

Measured on a Monad mainnet fork with real USDC and 28M gas:

| Batch | Before | After |
|---|---|---|
| 20 joins, no attacker | 20 join, 3,978,692 gas | 20 join, 4,077,234 gas |
| 20 joins, 1 attacker | 0 join, the batch reverts | 19 join, 4,371,126 gas |

This table was measured with a fixed limit of 500,000 per join. **Changed in 2.1.** On Monad testnet the first join of a new wallet needs 404,607 gas (`eth_estimateGas`, permit and welcome mint, no part), so 500,000 is too close. A fixed limit of 1,000,000 would make every batch more expensive, because Monad charges for the limit. The relayer now estimates each join (`estimateJoinGas`, which also replaces the free check of B-E), adds 20 %, refuses a join above 1,000,000, and sends the highest value of the batch as `joinGas`. Several attackers in one batch can each burn up to `joinGas`.

```typescript
// JoinBatcher: `send` is the current try/catch/finally body of `flush`, moved unchanged
private async send(chainRoomId: number, batch: Pending[]): Promise<void>

async submit(chainRoomId: number, order: OrderArg, permit: PermitArg): Promise<TxResult> {
  const roomQueue = this.room(chainRoomId)
  let hasCode: boolean
  roomQueue.inflight++ // idle() must see this join during the lookup

  try {
    hasCode = !!(await publicClient.getCode({ address: order.payer }))
  } finally {
    roomQueue.inflight--
  }

  return new Promise((resolve, reject) => {
    const pending = { order, permit, resolve, reject }

    if (hasCode) return void this.send(chainRoomId, [pending])

    roomQueue.queue.push(pending)
    // the max and timer lines stay as today
  })
}
```

**H — `TrackNFT.setActive` and `PartNFT.setActive`** (same change in both)

```solidity
mapping(uint256 => bool) public blocked;   // New: only the owner writes it
error Blocked(uint256 trackId);            // New (typeId in PartNFT)

// After the existing permission check, before `active` is written
if (msg.sender == owner()) blocked[trackId] = !active;
else if (active && blocked[trackId]) revert Blocked(trackId);
```

`_spend` and `mintLicense` keep reading `active`, so they do not change.

**I — `DuckWekRace.start`**

```solidity
error WrongPlayerCount(uint16 paidPlayers, uint16 fieldSize);   // New

// Before
room.players = players;
// After: that line is deleted, and this check follows the C1 check
if (players < paidPlayers) revert WrongPlayerCount(paidPlayers, players);
```

**J — `DuckWekVault._adoptConsumedPermit`**

```solidity
// New, after the signer check
if (usdc.allowance(payer, address(this)) != permit.value) return;
```

What remains: a second permit with the same value is still accepted while nothing has been spent since the first one. The payer signed that cap, and the allowance still limits the total.

**K — `Prices.ts` and `OrderService.joinRoom`**

```typescript
// New: USDC the wallet can spend, with the welcome mint when it still applies
export async function spendableUsdc(address: Address, firstSpendAt: Date | null): Promise<bigint> {
  const [balance, welcomeEnabled] = await Promise.all([
    publicClient.readContract({ address: addresses.usdc, abi: usdcAbi, functionName: 'balanceOf', args: [address] }) as Promise<bigint>,
    publicClient.readContract({ address: addresses.vault, abi: vaultAbi, functionName: 'welcomeEnabled' }) as Promise<boolean>,
  ])

  return balance + (welcomeEnabled && !firstSpendAt ? env.welcomeUsdc : 0n)
}

// joinRoom, after the session check
const player = await this.playerRepository.byAddress(orderInput.payer)

if ((await spendableUsdc(orderInput.payer, player?.first_spend_at ?? null)) < price) throw new BadRequestException('Not enough USDC for this ticket')
```

**L — `DuckWekVault.withdrawWithSig` and `WithdrawService`**

```solidity
uint256 public constant MIN_GASLESS_WITHDRAWAL = 10_000;   // New: 0.01 USDC
error WithdrawalTooSmall();                                // New

// withdrawWithSig, after the deadline check
if (withdrawal.amount < MIN_GASLESS_WITHDRAWAL) revert WithdrawalTooSmall();
```

`withdraw`, which the user calls and pays for, has no minimum.

```typescript
const MIN_GASLESS_WITHDRAWAL = 10_000n // 0.01 USDC

// prepare(): replaces `amount <= 0n`. submit(): new, before the signature check
if (amount < MIN_GASLESS_WITHDRAWAL) throw new BadRequestException('The minimum withdrawal is 0.01 USDC')
```

**M — order body and `OrderService.createRoom`**

```typescript
// ordersApi.ts
| { kind: 'create_room'; trackId: number; roomName: string; maxDucks: number; fillBots: boolean; shownPrice: string }

// OrderCreateRequest.ts
shownPrice: Joi.when('kind', { is: 'create_room', then: Joi.string().pattern(/^\d{1,30}$/).required(), otherwise: Joi.any().strip() }),

// OrderCreateDTO.ts
public shownPrice: bigint | null

// createRoom, after chainPrice
if (price > orderInput.shownPrice!) {
  await track.update({ rent_price: price.toString() })

  throw new ConflictException('The rent of this track changed. Check the new price and try again.')
}
```

The frontend reloads the tracks after this error, so the page shows the new price. The check is off chain because the payer signs no order (D7); a price field on chain would come from the same operator. Backend and frontend ship together, because `shownPrice` is required.

**N — names**

```solidity
// SvgLib, new
function isPrintable(string memory text) internal pure returns (bool) {
    bytes memory raw = bytes(text);
    for (uint256 index; index < raw.length; ++index) {
        if (uint8(raw[index]) < 0x20 || uint8(raw[index]) > 0x7e) return false;
    }

    return true;
}

// TrackNFT._create and PartNFT._createType, after the length check
if (!SvgLib.isPrintable(name)) revert BadName();
```

**O2 — `TrackNFT`** (only if the owner picks O2)

```solidity
uint96 public minRent = 100_000;       // New: 0.10 USDC
event MinRentSet(uint96 minRent);      // New
error RentTooLow(uint96 minRent);      // New

function setMinRent(uint96 value) external onlyOwner {
    minRent = value;
    emit MinRentSet(value);
}

// _create
if (!platform && rent < minRent) revert RentTooLow(minRent);
// setRent, before the write
if (rent < minRent) revert RentTooLow(minRent);
```

A later `setMinRent` does not change the rent of tracks that already exist.

**No code for finding 11 (accepted, D7) and finding 12 (item P).**

**Call flow:** unchanged on chain. In the backend, `JoinBatcher.submit` looks up the wallet code and then uses the queue or `send`; `flush` calls `send`. **Deleted symbols:** none.

## 6. UI/UX Changes (Lo-Fi)

Only item M changes the page. The other items need no new screen.

```
Track rent · Merapi Ring              1.40 USDC
[ Create room · 1.40 USDC ]           (today: "1 USDC")

When the rent went up after the page loaded:
  The rent of this track changed. Check the new price and try again.
  (the tracks reload and both prices update)
```

With C1 the backend `start` call can revert with `TooFewPlayers`; the lobby keeps the existing "waiting for players" state. Wording is a backend decision after approval.

## 7. Flowchart

```mermaid
flowchart TD
    S[start: operator] -->|paid players < minPlayers| R[revert TooFewPlayers]
    S -->|ok| T[ticks]
    T --> F[finalize: operator]
    F --> W[badge.award with real roomKey]
    J1[join request] -->|not enough USDC| JR[backend refuses, no gas spent]
    J1 -->|wallet has code| JS[own transaction]
    J1 -->|normal wallet| JB[shared batch]
    JS --> JG[joinBatch: at most joinGas per join]
    JB --> JG
    H1[create room] -->|chain rent above shown price| HR[backend refuses, price reloads]
    O1[owner turns item off] --> OB[blocked: holder cannot turn it on]
    M[createPlatformPart / createCreatorPart] -->|price outside range| PR[revert PriceOutOfRange]
    P[join / buy: spend] --> Q{platform item?}
    Q -->|yes| X[credit full price to current treasury]
    Q -->|no| Y[split owner / treasury]
```

## 8. Verification Plan

1. A: test that after `finalize`, `Badge.titles(tokenId).roomKey == keyOf(roomId)`. It fails on the current code.
2. B: test that after `setTreasury(newT)`, a join on a platform track and a platform part purchase credit 100% to `newT` and 0 to the old treasury. It fails on the current code. This also resolves the `UNVERIFIED` field names.
3. C1: test that the default is `1`; that after `setMinPlayers(2)`, a room with one paid player reverts `TooFewPlayers` even with `players = 20`, and a room with two paid players passes; that a non-owner call to `setMinPlayers` reverts; that `setMinPlayers(0)` reverts `InvalidMinPlayers`. With the default `1` no existing one-player test changes; run the full suite to confirm. Measure the gas of `start` before and after.
4. E: read-back of §4.1 against `permitAndSpend`, `spend`, `createCreatorPart`.
5. F: test that a part priced at `minPartPrice - 1` and `maxPartPrice + 1` reverts `PriceOutOfRange` and that the two boundary prices pass; that `setPartPriceRange(1e6, 1000e6)` by the owner lets a 1000 USDC part be created; that a non-owner call reverts; that `min_ == 0` and `min_ > max_` revert `InvalidPriceRange`. Resolves the `UNVERIFIED` note on existing tests.
6. `forge test` (full), then `./script/export-abi.sh` if the ABI changed.
7. `slither .` after the change: no new vulnerability result. The prototype gave one style note (`cyclomatic-complexity` on `PartNFT._createType`).
8. I: test that one paid player and `players = 20` keep `rooms(id).players == 1`, and that `players` below the paid count reverts `WrongPlayerCount`. In `test_start_fixesStartBlock_seed_commitsParticipants` three wallets pay and the test expects 4; it changes to 3. The seed and event checks in that test stay.
9. G: repeat the fork test of §5 (20 joins, 0 and 1 attacker, plus 5 attackers). Then measure one real join with a new permit and an equipped part on Monad testnet (done, see C5).
10. G backend: test that a payer with code goes alone, that others share a batch, and that `idle()` waits for a join that is still in the code lookup.
11. D2: test that a licence moved to a second wallet cannot join the same room, and that it can join another room.
12. H: test for tracks and parts: owner off, holder on reverts `Blocked`; owner on, holder off and on passes.
13. J: test that the second permit of one nonce reverts with `SessionExpired` after the first session ends. `test_permitAndSpend_frontRunPermitDoesNotBlockOrder` must still pass.
14. K, L, M: test a join with 0 USDC, a first join with the welcome mint on, withdrawals of 0 and 9,999 units through `submit` and through `withdrawWithSig`, and a room order with an old lower price. In each refused case the relayer sends no transaction.
15. N and O2: test the names `41 ff` and `41 ef bf be`, and a rent of `minRent - 1` and `minRent`, in both `createCreatorTrack` and `setRent`.

## 9. Open Questions for the Owner

1. C: decided (C1, settable, default 1). Open: when to call `setMinPlayers(2)`; before the mainnet redeploy goes public?
2. D: D1 (no change until Q4) or D2 (one use per room)? The plan now recommends D2.
3. O: does the owner want a minimum creator rent (O2, default 0.10 USDC), or no change (O1)? O2 changes D4. A maximum rent is not proposed, because item M covers the price surprise.
4. F: should the range also apply to platform parts, or only to creator parts? The plan applies it to both until the owner says otherwise.
5. Redeploy: after this plan is implemented and tested, the owner gives the go and the owner key. Until then nothing is deployed.
6. C1: confirm that the check counts paid players and not the `players` argument (§3 item C).
7. P: confirm P1 (no refund in this plan)?
8. Order of work: may the backend items (G backend, K, L, M) be built and released first? They need no redeploy.

# Part B: Relayer, Backend and Frontend

## B1. Problem Statement

Part A covers the contracts. Part B covers the code around them on commit `79b9e63`: `backend/`, `frontend/` and the deploy files. Two dangers matter most: the relayer key pays all gas and can charge every open session, and a failure between the chain and the database can take a player's USDC and give nothing back.

**Proof** column:
- **Test**: the real service code ran against the real contracts on a local chain with fake keys. The database was replaced by in-memory repositories with 5 ms per query.
- **Code**: read only. No test ran.

No live server was attacked, no testnet or mainnet transaction was sent, and no `.env` value was opened.

### B1.1 Backend and relayer findings

| # | Level | Finding | Code | Proof |
|---|---|---|---|---|
| 1 | High | **Someone signs in as another player.** A join that fails on chain publishes the player's permit signature. The attacker asks `/auth/nonce` for the same limit and end time, sends the public signature to `/auth/verify`, and gets that player's token. The attacker can then spend the player's session on rooms and parts. The attacker cannot withdraw. | `AuthService.nonce`, `verify` | Test: the attacker's order took 1 USDC from the victim |
| 2 | High | **The player pays and gets nothing when the RPC reply is lost.** The relayer sends the same order again, the chain answers "already used", and the backend records a failure. | `Relayer.sendTx`, `write` | Test: room 1 USDC, ticket 0.10 USDC and part 1 USDC were taken; no room, no seat and no part in the database. For `start`, the room can never race |
| 3 | High | **The RPC key leaks to anyone.** When the RPC provider answers with an error, the API returns the full error text, which holds the RPC URL and its key. An attacker can cause the error by using up the RPC quota. | `BaseController.fail`, reached from `/api/auth/nonce` and `/api/me` | Test with HTTP 429 |
| 4 | High | **A player pays a ticket and is not in the race.** A join that arrives while the host starts the race passes the status check, is charged, and misses the list of racers. | `OrderService.joinRoom`, `RaceService.start` | Test: joins sent 0, 10 and 20 ms after start were all paid and all missing |
| 5 | High | **Relayer MON drain by failed joins.** A wallet that signs in and then removes its USDC allowance fails every join, and the relayer pays. A USDC balance check (Part A item K) does not stop this. | `OrderService.joinRoom` | Test: 5 joins sent, 5 relayer transactions, about 225,000 gas each, with 4 USDC still in the wallet |
| 6 | Medium | **Anyone can block a player's sign-in.** `/auth/verify` checks only the newest request of an address. An attacker who keeps calling `/auth/nonce` with that address makes each real signature fail. Room pages show player addresses. | `AuthNonceRepository.latestValid` | Test |
| 7 | Medium | **Two start requests break the live race.** The second one fails and removes the first from memory. The race goes on, but cheers and late viewers stop working and the room shows as a lobby. | `RaceService.start`, `abort` | Test |
| 8 | Medium | **A short database outage stops the whole API** and every running race. One socket handler has no error handling. | `RaceGateway` `duck:updated`; also the tick promise in `RaceService.sendTick` | Test for the handler; code for the tick |
| 9 | Medium | **No request limits** on sign-in, join, buy, withdraw and socket events. Only room creation has a limit, and it can be passed with parallel requests. | `routes/`, `RaceGateway` | Code |
| 10 | Medium | **No check of the relayer's MON.** `FINANCE.md` says the relayer is monitored. No code does it. Without MON, a paid room cannot start. | `Relayer` | Code |
| 11 | Medium | **A restart during a race loses the race.** Live races are only in memory. A deploy, a crash or a Fly stop leaves the room in `race` forever and the host cannot start it again. | `RaceService.live`, `fly.toml` | Code |
| 12 | Medium | **A room holds more ducks than its limit.** Parallel joins all pass the count check. | `OrderService.joinRoom` | Test: 25 players in a room of 20 |
| 13 | Medium | **Packages with known security reports.** Backend: 16 (7 high), including `express`, `joi`, `socket.io` and `ws`. No attack on DuckWek was tried. | `backend/package.json` | `npm audit`, 2026-12-25 |
| 14 | Low | The database connection accepts any TLS certificate. | `config/database.ts` | Code |
| 15 | Low | `CORS_ORIGINS` allows every website when it is not set. Tokens do not name the chain, so a staging token works in production if both use the same `JWT_SECRET`. | `config/env.ts`, `AuthService.verify` | Code |
| 16 | Low | The deploy workflow uses `setup-flyctl@master`. A change in that repository runs with the Fly token. The production workflow has no `--ha=false`, although the API must run on one machine. | `.github/workflows/` | Code |
| 17 | Low | When `finalize` fails three times, the room returns to `lobby` and nobody can settle it. | `RaceService.finish` | Code |
| 18 | Low | The race uses the newest track layout, not the version that the chain stored for the room. | `RaceService.start` | Code |

### B1.2 Frontend findings

| # | Level | Finding | Code | Proof |
|---|---|---|---|---|
| F1 | High | **Next.js 16.2.6 has known security reports, one group rated critical.** The app does not use Server Actions, middleware or `next/image`, so several do not apply. Which ones reach DuckWek on Vercel was not tested. | `frontend/package.json` | `npm audit`; fixed in 16.5.3 |
| F2 | Medium | **The page signs whatever the API sends.** It does not check the receiver, the amount or the token. A hacked API could ask for a permit to an attacker. A wallet app shows the details; a passkey wallet does not. | `SessionContext.signIn`, `withdraw` | Code |
| F3 | Medium | **The ticket price is fixed text: 0.10 USDC.** The owner can set it from 0.01 to 1 USDC, and the player then pays more than the button says. | `Onboarding.tsx:37,184,188` | Code |
| F4 | Medium | **`/api/rpc` is open to anyone.** Other people can use the project's RPC quota, and can also send transactions and read logs through it. The app itself does neither. | `app/api/rpc/route.ts` | Code |
| F5 | Medium | **The session limit goes up to 100,000 USDC.** A leaked relayer key or a stolen session can spend up to that limit. | `lib/config.ts:17`, `SESSION_CAP_MAX` | Code |
| F6 | Low | **No protection against framing.** Another website can show DuckWek inside its own page and trick the player into tapping. | `next.config.ts` | Code |
| F7 | Low | **Sign out is only local.** The token still works on the server for up to 48 hours, and the live connection stays signed in. | `SessionContext.signOut`, `socket.ts` | Code |
| F8 | Low | **`race:aborted` shows no message.** The host sees the lobby again without a reason. | `useRoomLive.ts:64` | Code |
| F9 | Dormant | **Passkey wallets are not safe enough to turn on.** The private key is stored as plain text in the browser. If the phone does not support the needed feature, the app silently makes a "device wallet". If a passkey gives no key, the app silently makes a new empty wallet. There is no backup. Today `PASSKEY_ENABLED = false`, so new players cannot reach this. | `lib/passkey.ts`, `SessionContext.tsx:283` | Code |

### B1.3 Checked and in order

- An order's payer always comes from the token, so a player cannot send another wallet's address.
- A withdrawal needs the owner's own signature, including the receiver and the amount.
- Only the host can start a room. Cheers count at most 5 per second per player, also with several connections.
- No code logs the relayer key. Git holds only `.env.example` files, and `backend/.env.staging` is ignored.
- The frontend has no raw HTML rendering.
- Creator tracks and parts cannot be made through the API today: no route calls them.

## B2. Definition of Done

1. Each approved item has a test in `backend/test/` or `frontend/__tests__/` that fails before the change and passes after it.
2. A normal room still works from sign-in to settlement on staging.
3. `npm run build` passes in both folders.
4. No contract or ABI change.
5. The owner has replaced the RPC key after item C is live.

## B3. Feature Description

| Item | Fixes | Change | Recommendation |
|---|---|---|---|
| B-A | 1 | Refuse a sign-in whose owner, permit nonce, end time and limit were already used. | Do it first |
| B-B | 2 | When a reply is lost, look up the transaction by its hash for up to 20 seconds. Never send again while the result is unknown. | Do it first |
| B-B2 | 2 | Save the transaction hash before sending. A job finishes payments that are still open, also after a restart. | Do it |
| B-C | 3 | Return a fixed message for unknown errors, and log without the URL. | Do it first, then replace the key |
| B-D | 4, 12 | The room closes for joins the moment the host starts. Start waits until every open ticket is saved. Open tickets count as seats. | Do it first |
| B-E | 5 | Test each join with a free `eth_call` before it enters a batch. One open payment per wallet. | Do it first. Replaces Part A item K |
| B-F | 6 | `/auth/nonce` returns a `requestId`, and `/auth/verify` checks that request. | Do it, together with the frontend |
| B-G | 7 | Only one start per room at a time. A failed start cannot remove another race. | Do it |
| B-H | 8 | Handle errors in the socket handler and the tick. | Do it |
| B-I | 9 | Request limits (§B5). They are keyed by wallet, or by IP plus wallet, because a whole venue can share one IP. | Do it |
| B-J | 10 | Read the MON balance every minute. Log an error below 5 MON. Refuse new rooms below 1 MON. | Do it; the owner sets both numbers |
| B-K | 11, 17 | On shutdown: refuse new starts and let running races finish. On boot: mark interrupted races as failed. Retry a failed `finalize`. | Do it |
| B-L | 13, F1 | Update packages, one group per commit. | Do it |
| B-M | 14 to 16, 18 | Check the database certificate; require `CORS_ORIGINS`; put the chain in the token; pin the workflow; use the layout version of the room. | Do it, lower priority |
| B-N | F2 | Check the request before signing. | Do it |
| B-O | F3 | Show the ticket price from the API. Refuse the order if the chain price is higher than the price shown. | Do it, with Part A item M |
| B-P | F4 | Remove `eth_sendRawTransaction` and `eth_getLogs`, refuse other websites, add a Vercel firewall limit. | Do it |
| B-Q | F5 | **Decision.** Lower the maximum session limit to 100 USDC. | 100 USDC; the largest preset today is 50 |
| B-R | F6, F7, F8 | Security headers, server-side sign-out, message on an aborted race. | Do it |
| B-S | F9 | Keep `PASSKEY_ENABLED = false` until the wallet has its own plan. | Do nothing now |

**Not solved here:** one relayer key still signs everything (Part A finding 11, accepted by D7). Items A, E, I and Q reduce the damage. They do not protect against a stolen key.

## B4. Impacted Files

| File | Change |
|---|---|
| `backend/app/Http/Controllers/BaseController.ts` | MODIFY `fail` (C) |
| `backend/app/Http/Services/Auth/AuthService.ts`, `Repositories/Auth/AuthNonceRepository.ts`, `DTOs/AuthVerifyDTO.ts`, `Requests/Auth/AuthVerifyRequest.ts`, `Controllers/Auth/AuthController.ts`, `routes/auth/api.ts` | MODIFY (A, F, M, R) |
| `backend/app/Chain/Relayer.ts` | MODIFY `sendTx`, `write`; add `sendAndConfirm`, `checkJoin`, `UnknownOutcomeError` (B, E) |
| `backend/app/Chain/JoinBatcher.ts` | MODIFY: add `enter`, `leave`, `open`; `idle` becomes `closeAndDrain` (D) |
| `backend/app/Http/Services/Order/OrderService.ts` | MODIFY `create`, `joinRoom`; add `payTicket` (D, E, O) |
| `backend/app/Http/Services/Race/RaceService.ts` | MODIFY `start`, `abort`, `sendTick`, `finish`; add `prepare` (D, G, H, K, M) |
| `backend/app/Sockets/RaceGateway.ts` | MODIFY (H, I, R) |
| `backend/app/Chain/PaymentReconciler.ts` | [NEW] (B2). Reuse check: `CatalogSync.ts` is the timer pattern to copy; it only reads the catalog |
| `backend/app/Chain/RelayerHealth.ts` | [NEW] (J). Reuse check: `RpcStats.ts` counts calls and reads no balance |
| `backend/app/Http/Middlewares/RateLimitMiddleware.ts` | [NEW] (I). Reuse check: `AuthenticationMiddleware` is the only middleware; `recentPrepared` counts one payment type in the database |
| `backend/routes/*`, `backend/index.ts`, `config/env.ts`, `config/database.ts` | MODIFY (I, J, K, M, Q) |
| `backend/fly.toml`, `fly.stage.toml`, `.github/workflows/backend-fly*.yml` | MODIFY (K, M) |
| `backend/test/audit/` | [NEW] tests |
| `frontend/contexts/SessionContext.tsx`, `http/auth/authApi.ts` | MODIFY (F, N, R) |
| `frontend/lib/sessionCheck.ts` | [NEW] (N). Reuse check: `lib/config.ts` checks only what the player types |
| `frontend/components/play/Onboarding.tsx`, `lib/types.ts`, `http/orders/ordersApi.ts` | MODIFY (O) |
| `frontend/app/api/rpc/route.ts`, `next.config.ts`, `lib/config.ts`, `lib/useRoomLive.ts`, `http/realtime/socket.ts` | MODIFY (P, Q, R) |
| `backend/package.json`, `frontend/package.json` and lock files | MODIFY (L) |

No migration. Item F uses the existing `auth_nonces.nonce` column, and B2 uses `payments.tx_hash` and `payments.meta`.

## B5. Code Shape

Items A to H, without B2, were built in a copy outside the repository. They pass the type check and the tests of §B8. Item N's check function was tested too. Everything else in this section is `UNVERIFIED`.

**A and F: sign-in**

```ts
// AuthNonceRepository. New; latestValid is deleted
byRequest(address: string, nonce: string): Promise<AuthNonce | null>   // unused and not expired
alreadySignedIn(authNonce: AuthNonce): Promise<boolean>                // used row, same address, permit_nonce, deadline, session_cap

// AuthService.nonce      Before: { session }      After: { session, requestId }
// AuthService.verify, after the signature check
if (await this.authNonceRepository.alreadySignedIn(authNonce)) throw new UnauthorizedException('This sign-in was already used, sign again')
```

**B: lost reply**

```ts
// Relayer.sendTx calls sendAndConfirm(raw) instead of the direct request
private async sendAndConfirm(raw: Hex): Promise<any> {
  try {
    return await sendClient.request({ method: 'eth_sendRawTransactionSync', params: [raw] })
  } catch (error) {
    const code = rpcCodeOf(error)

    if (code !== null && code !== TIMEOUT_CODE) throw error   // the node refused it

    // poll eth_getTransactionReceipt(keccak256(raw)) for 20 s, then:
    throw new UnknownOutcomeError(hash)                        // write() does not retry this error
  }
}
```

`TIMEOUT_CODE = 4` comes from EIP-7966. Monad documents the method but not its timeout code, so the real code is `UNVERIFIED` until §B8 step 3.

**B2: open payments**

```ts
// write(..., onSigned?: (hash: Hex) => Promise<void>) saves payments.tx_hash before the send
export async function reconcilePayments(): Promise<number>
// every 60 s and on boot: for pending payments with a hash, read the receipt, then run the normal completion step or mark failed
```

After `UnknownOutcomeError` the payment stays `pending`, and the API answers `Your payment is being confirmed. Do not pay again.`

**C: error reply**

```ts
console.error('[api]', (error as any)?.shortMessage || (error as Error)?.name)
response.status(500).json({ status: false, message: 'Something went wrong, try again' })
```

**D: closing the room**

```ts
enter(chainRoomId: number): number            // throws 'This race already started' when closed; returns open tickets
leave(chainRoomId: number): void              // in finally, after the player row is saved
open(chainRoomId: number): void               // after an aborted start
closeAndDrain(chainRoomId: number, timeoutMs = 40_000): Promise<void>   // on timeout it opens the room again and throws

// OrderService.joinRoom
const joining = joinBatcher.enter(chainRoomId)

try {
  if ((await this.roomRepository.countPlayers(room.id)) + joining > room.max_ducks) throw new BadRequestException('Room is full')

  return await this.payTicket(orderInput, room, chainRoomId)
} finally {
  joinBatcher.leave(chainRoomId)
}
```

If `prepare` fails after the room closed, it must call `open` again. The prototype does this only in `abort`.

**E: free check before a join**

```ts
// Relayer. eth_call with the Race contract as the caller, which is how the chain runs it
checkJoin(order: OrderArg, permit: PermitArg): Promise<void>
// OrderService.create: `inflight` holds the payer, for all three order types
```

Part A item G still decides how a wallet with code is batched, because such a wallet can pass this check and fail later.

**G: one start**

```ts
private starting = new Set<string>()          // checked and set before the first await
// abort
if (this.live.get(liveRace.code) === liveRace) this.live.delete(liveRace.code)
```

**I: limits (proposal)**

| Route | Key | Limit |
|---|---|---|
| `/auth/nonce`, `/auth/verify` | IP + wallet | 10 per minute |
| `/auth/*` | IP | 600 per minute |
| `/api/orders` | wallet | 20 per minute, and 5 failures per 10 minutes |
| `/api/withdraw/*` | wallet | 5 per minute |
| `room:watch` | connection | 10 per 10 seconds |

The IP comes from `Fly-Client-IP`. The limits are kept in memory, because the API runs on one machine.

**K: shutdown.** On `SIGTERM`: refuse new starts, wait until no race runs, then exit. `fly.toml` needs a matching `kill_timeout`; the allowed maximum is `UNVERIFIED`. Fly stops a machine that has no traffic, so a race that nobody watches can also be stopped.

**N: check before signing**

```ts
// frontend/lib/sessionCheck.ts
export function assertSessionPermit(typedData: SessionTypedData, expected: { owner; spender; token; chainId; value; maxDeadline }): void
export function assertWithdrawal(typedData: any, expected: { owner; amount; vault; chainId }): void   // `to` must equal owner
```

`spender`, `token` and `vault` come from `NEXT_PUBLIC_VAULT_ADDRESS` and `NEXT_PUBLIC_USDC_ADDRESS`. If one is missing, the page must not sign.

**R: headers**

```ts
// next.config.ts, all paths
Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'self'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
```

**Call flow, join:** `create` (one payment per wallet) → `enter` → seat check → `payTicket` → `checkJoin` → batch → save player → `leave`.

**Deleted:** `AuthNonceRepository.latestValid`, `JoinBatcher.idle`.

## B6. UI/UX Changes (Lo-Fi)

```
Join button        [ Join · 0.10 USDC ]        price from the API, two decimals
Unknown payment    Your payment is being confirmed. Do not pay again.
Late join          This race already started                (no charge)
Host, tickets open Some tickets are still being confirmed, start again in a moment
Race aborted       The race could not start. Try again.
Bad sign request   This sign-in request does not match what the page shows. Nothing was signed.
Limit sheet        Maximum 100 USDC                         (item Q)
```

## B7. Flowchart

```mermaid
flowchart TD
  J[Join request] --> O{Room open?}
  O -- no --> X1[Refuse, no charge]
  O -- yes --> S{Seat free?}
  S -- no --> X2[Room is full]
  S -- yes --> C{Free check passes?}
  C -- no --> X3[Refuse, no relayer gas]
  C -- yes --> T[Send transaction]
  T --> R{Reply?}
  R -- success --> P[Save player, then leave the gate]
  R -- lost --> H[Look up the hash for 20 s]
  H -- found --> P
  H -- unknown --> W[Payment stays pending, reconciler finishes it]
  B[Host starts] --> D[Close the room, wait for open tickets] --> G[Read players and race]
```

## B8. Verification Plan

Results so far, on the copy outside the repository:

| Test | Today | With the prototype |
|---|---|---|
| Reuse a public signature (A) | Token given | Refused; the player can still sign in |
| Lost reply: room, join, part, start (B) | Paid, nothing received | All four complete |
| RPC error text (C) | Key in the reply | Fixed message |
| Join 0, 10, 20 ms after start (D) | Paid, not in the race | Refused, not charged |
| 24 parallel joins, limit 20 (D) | 25 in the room | 20 in the room |
| 5 joins without allowance (E) | 5 relayer transactions | 0 |
| Attacker calls `/auth/nonce` (F) | Player cannot sign in | Player signs in |
| Two starts (G) | Race lost from memory | Second one refused |
| Database down (H) | Process exits | Process stays up |
| Normal room with 5 joins | Works | Works |

Still to do:

1. Move these tests to `backend/test/audit/` and run them with a real Postgres. Ask the owner before Postgres is started.
2. B2: stop the process after the send and before the save, then start it. The payment must complete once.
3. On Monad testnet, with the owner's go: send with a very short timeout and record the error code.
4. I: 200 sign-ins from one IP within a minute must pass; the 11th for one wallet must fail.
5. J: test with a balance below each number.
6. K: send `SIGTERM` during a race; the race must settle before the exit.
7. L: build both apps and run the existing tests after each group of updates.
8. N: wrong spender, token, chain, owner, amount and receiver are all refused.
9. P: sign-in, chain switch and withdrawal still work with the shorter method list, on MetaMask and WalletConnect.
10. Full room on staging from two phones.

## B9. Open Questions for the Owner

1. **Q:** maximum session limit of 100 USDC?
2. **J:** warning at 5 MON and stop at 1 MON? Where should the warning go? Today there is only the server log.
3. **R:** does any page, for example the DeltaV profile, need to show DuckWek in a frame? If so, that site must be allowed.
4. **Order of work:** A to H first in one backend and frontend release, then the rest?

### B9.1 For the owner to check in the dashboards

These are not visible in the code.

- Fly: is `CORS_ORIGINS` set in production? Is there exactly one machine? Who can read the secrets?
- Is `JWT_SECRET` different in production and staging, and at least 32 random bytes?
- GitHub: can `FLY_API_TOKEN` only deploy these two apps?
- Vercel: does `NEXT_PUBLIC_RPC_URL` hold a private RPC key? Everything named `NEXT_PUBLIC_` is visible to visitors.
- RPC provider: is there a spending limit on the key?

# Part C: Decisions and Staging Rollout

## C1. Decisions

| Question | Decision |
|---|---|
| Part A: C1 | `start` checks the paid count. `minPlayers` stays `1` until the owner calls `setMinPlayers(2)` |
| Part A: D, F, O, P | D2, range on platform and creator parts, O2 (0.10 USDC), P1 (no refund) |
| Part A: L | 0.01 USDC |
| Part B: Q | Maximum session limit 100 USDC |
| Part B: J | Log an error below 5 MON, refuse new rooms below 1 MON. The warning goes to the server log |
| Part B: R | No other site may frame DuckWek |

## C2. Changes against the earlier text

| Item | Change |
|---|---|
| Part A: K | Replaced by B-E. `spendableUsdc` is not added |
| Part A: G | The code lookup needs no extra counter, because `enter` and `leave` (B-D) already hold the room |
| Part A: M, B-O | `shownPrice` is required for `create_room` and for `join_room`. `RoomState` carries `ticketPrice` |
| B-B2 | No separate `PaymentReconciler` file. The completion steps belong to `OrderService`, so `reconcilePayments` is a method there. The live request and the job use the same `complete*` methods, which read the room and part details from `payments.meta` |
| B-D | `start` also refuses while a ticket of the room is still `pending` in the database |
| B-K | A failed `finalize` leaves the race `settling`; `RaceService.settlePending` retries it every minute and on boot. An interrupted room returns to `lobby` when the chain still shows it open, and closes when it does not |
| B-M | The Supabase root certificate is in `backend/config/databaseCertificate.ts` (it is public) |
| B-M | The layout of the room is read from the chain by `backend/app/Chain/RoomLayout.ts` [NEW]. Reuse check: `CatalogSync.ts` reads the newest layout of every track and writes it to the database |
| B-P | Requests from other websites are refused. Requests without an `Origin` stay allowed, because a wallet extension sends none. The chain definition given to wallets uses the public Monad RPC, so our proxy is never stored in a wallet |
| B-R | `POST /api/auth/sign-out` ends the session named in the token |
| B-E | `checkJoin` is now `estimateJoinGas` (Part A item G) |
| B-F | The JWT carries the chain id and the session id. Players sign in once more after the release |
| B-K | `kill_signal = "SIGTERM"` and `kill_timeout = 300` in both Fly files. 300 seconds is the maximum in the Fly documentation |

## C3. Environments

Checked on 2026-12-25 by reading only names, hosts and public addresses.

| | Staging | Production |
|---|---|---|
| Backend file | `backend/.env.staging` | `backend/.env` |
| `PGUSER` in the local file | `postgres.vayxhgxtixskigktaaey`: was suspended, active again since 2026-12-26 | `postgres.jflxyciuucazhopdneai`: this project no longer exists |
| `PGUSER` on Fly | the same, works | `postgres.ebjxmecxtnuqwpagrfpm` (eu-north-1), works |
| Fly app | `duckwek-stage-api` | `duckwek-api` |
| Vercel project | `duckwek-stage` | `duckwek-app` |
| Chain | 10143 | 143 |

The backend reads `PG*`, not `DB_*`. The root `.env` points to a third, older database and is not used. Staging and production had the same `JWT_SECRET`; staging gets its own.

Contract addresses go to `smart-contract/.env` (`TESTNET_*`), `backend/.env.staging`, the Fly secrets of the staging app and the Vercel variables of the staging project. A value with a key in it (the RPC URL) stays on the server as `RPC_UPSTREAM_URL`; only public values use `NEXT_PUBLIC_`.

## C4. Staging rollout

1. Deploy with the owner key `0x5617…CAE4` and the existing MockUSDC. Then the owner calls `MockUSDC.setVault` and `Vault.setWelcomeEnabled(true)`.
2. Run `CheckDeploy`.
3. Move the staging rows that point to the old contracts into the schema `archive_20261225`, in the same database. Nothing is lost.
4. Set addresses and secrets, deploy the API and the page, run the end-to-end tests.
5. Stop the Fly machine.

Status on 2026-12-26: all steps are done. Step 3: every table is copied to `archive_20261225` with equal row counts; rooms, races, ticks, payments, licences, titles and nonces are then emptied, players keep their name, and ducks keep their look but lose the parts and results of the old contracts. No migration was needed. Step 5: the app now has one machine, and it is stopped; it starts on the first request.

Production is not touched by this plan.

## C5. Results (2026-12-25)

| Check | Result |
|---|---|
| `forge test` | 128 passed, 0 failed |
| `backend/test/audit/` on a local chain | `signIn`, `payment`, `race`, `limits` pass |
| `backend/test/audit/testnet.e2e.ts` on Monad testnet | Part bought, room opened, two joins (one with a new permit and an equipped part), race run and result recorded. The database is replaced by memory in this test |
| `frontend/__tests__/rpc-proxy.mjs` | 12 of 12 |
| Staging page | Headers present; `eth_getLogs`, `eth_sendRawTransaction` and other websites get 403 |
| `npm audit` | Backend: 17 to 2 (`uuid` through `sequelize`, moderate). Frontend: 33 remain, all through the wallet libraries, no fix without a breaking change |
| `backend/test/e2e/` on the staging API, real database and Monad testnet (2026-12-26) | `flow`, `cheer`, `limit`, `cadence`, `withdraw` pass. One race with three players cost 0.400 MON in total. `withdraw` used a new creator track, "Withdraw Test" (token 3), which stays in the staging catalog |
| "Create room" screen (`CreateRoom` in `Profile.tsx`) | The content above the price scrolls, the price and the button stay at the bottom. The room name starts empty, and the button is off and reads "Name your room first" until a name is typed. Checked with three tracks at 1440x740 and 500x640 |
| Not tested | A full room from two phones (Part B, verification step 10), and a machine stop during a race on Fly (tested on a local chain only) |

Gas charged on testnet:

| Transaction | Gas |
|---|---|
| Buy part, first order of a wallet | 619,600 |
| Create room, first order of a wallet | 665,243 |
| Batch of two joins | 1,148,915 |

New testnet contracts, owner `0x5617…CAE4`, `CheckDeploy` OK, deployed through the Alchemy RPC. All eight are verified through the Monad verification API (`https://agents.devnads.com/v1/verify`, the route of the monskills `scaffold` skill): MonadVision "perfect match" and Monadscan "Pass - Verified". Every later deploy uses the same RPC and the same route. They replace the addresses of plan 0013 §12.8. MockUSDC stays `0x13c1E35Da2A4fD71Bc04EB06B67c8a2D49239eFb` and now accepts welcome mints from the new Vault only.

| Contract | Address |
|---|---|
| TrackNFT | `0x1962060E0d36bbFe7bCdAbB4D90050D7a4167642` |
| PartNFT | `0x8a4E4e76C7Ec7e0039BdE34DBC1275dF6632B341` |
| Badge | `0xB6FecA34529Ebd1F58Ae14855C053a2eD5A8fFf1` |
| DuckWekVault | `0x558Fa6Dfc79B3bbE04F5AB692BC59633445a3809` |
| DuckWekRace | `0x0a0fF00216626713045f4f480e19D2DcAC502035` |
| PartRenderer | `0x0000d0BA043F23b151B3041d704751FF89B97788` |
| TrackRenderer | `0x5b9381De9ebe7286f632561E917b2D1F938476af` |
| BadgeRenderer | `0x46E1cddFdEEAe446c1a47690C1A7f356cA0ce61F` |

## C6. An RPC error after sending (2026-12-27)

**Problem.** B-B covers a lost reply, but not a reply that is an error. When the RPC accepts a transaction and then answers with an error code, `Relayer.write` sends again. The second attempt is refused ("already used"), and the payment is stored as failed although the player paid. Proven for `createRoom`: 1 USDC is gone and there is no room. In a join batch the second attempt marks every player as failed. Buying a part and publishing were fixed in `0015` §3.7 R7.

**Definition of done.** After such an error the room exists, the player is in the room, and the withdrawal is confirmed, each paid once. A transaction that the network really refused is still sent again.

**Impacted files.** `backend/app/Chain/Relayer.ts` (MODIFY), `backend/test/audit/{harness,payment.test,market.test}.ts` (MODIFY). No contract, database or screen changes.

**Code shape, `Relayer.ts`:**

```ts
// Before: with sendsOnce, any error after signing became UnknownOutcomeError at once
// After
private async sendAndConfirm(raw: Hex, nonce: number, sendsOnce: boolean): Promise<any>
// error code from the RPC and sendsOnce: look for the receipt; no receipt because it was dropped: throw the RPC error, so write() may send again
private async receiptUnlessDropped(hash: Hex, nonce: number): Promise<any | null>
// polls for 20 s. Receipt: return it. Nonce used by another transaction in 5 polls in a row and still no receipt: null. Neither: UnknownOutcomeError, and reconcilePayments finishes the payment later

createRoom, joinBatch, withdraw: options gain sendsOnce: true
```

**Reuse check.** `waitForReceipt` waits for a transaction that was accepted; it cannot tell that one was dropped. `isNonceSpent` is reused.

```mermaid
flowchart TD
  A[Simulate] --> B[Sign, store the hash, send] --> C{RPC answer}
  C -->|receipt| D[Paid: room, seat or withdrawal]
  C -->|error| E{Receipt of that hash?}
  E -->|yes| D
  E -->|no, the nonce went to another transaction| A
  E -->|not known after 20 s| F[Being confirmed, finished by the recovery]
```

**Verification.** `payment.test.ts` and `market.test.ts` with an RPC that accepts and then answers -32603: room, single join, batch of joins, withdrawal; each is paid once and confirmed. An operator nonce that is out of step is still repaired by a second attempt. All tests in `test/audit/`, then `flow` and `market` on staging.

`start`, `tick` and `finalize` are not changed: no player pays in them.
