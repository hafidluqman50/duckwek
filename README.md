<div align="center">

# <img src="./frontend/public/logo.png" width="420" alt="DuckWek" />

### Live room-wide duck racing on Monad · one race step per block

[![Solidity](https://img.shields.io/badge/Solidity-0.8.26-363636?logo=solidity)](https://soliditylang.org/)
[![Foundry](https://img.shields.io/badge/Foundry-Framework-yellow)](https://book.getfoundry.sh/)
[![Express](https://img.shields.io/badge/Express-TypeScript-000?logo=express)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Sequelize-4169E1?logo=postgresql&logoColor=white)](https://sequelize.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org/)
[![Monad](https://img.shields.io/badge/Monad-Mainnet%20%7C%20Testnet-836EF9)](https://monad.xyz/)

**DuckWek is a live race for one room. Scan the QR, pay a 0.10 USDC ticket, meet your duck, and race the room. Every Monad block moves every duck one step; the chain records the seed, the ticks and the result, and anyone can replay the race.**

[Live App](https://duckwek-app.vercel.app) · [Demo Video](./docs/demo/duckwek-demo.mp4) · [Reels Cut](./docs/demo/duckwek-demo-vertical.mp4) · [API](https://duckwek-api.fly.dev) · [Frontend](./frontend) · [Backend](./backend) · [Smart Contracts](./smart-contract) · [Plans](./docs/plans)

<br/>

<img src="https://img.shields.io/badge/Payments-USDC%20only-FFC93C?style=for-the-badge" alt="USDC only"/>
<img src="https://img.shields.io/badge/Gas-sponsored-1E1446?style=for-the-badge" alt="Gas sponsored"/>
<img src="https://img.shields.io/badge/Prize%20pool-none-F25F5C?style=for-the-badge" alt="No prize pool"/>
<img src="https://img.shields.io/badge/Contracts-verified-836EF9?style=for-the-badge" alt="Verified contracts"/>

</div>

---

## Overview

The room is the product: 100 people, one projector, one QR, one race.

- **One block = one step.** `start` fixes `startBlock` and the seed from `prevrandao`; the relayer sends one tick transaction per block. The step is `block.number - startBlock`.
- **One signature.** A player signs an EIP-2612 permit at connect. Every later order is charged under it; the relayer pays gas. Players never hold MON.
- **No betting.** Rent, tickets and part licenses only. Nothing flows from losers to winners; podium titles are soulbound and cannot be bought.
- **Replayable.** The seed, the ordered participants and the published cheer log reproduce every position. The live run matched 27 of 27 pushed ticks.
- **Immutable contracts.** No proxy. A future change is a migration, planned in `docs/plans/0002-mainnet-migration.md`.

The product surface:

- **Phone `/play`** — connect, join, duck profile, part shop, live race, CHEER, result, withdraw.
- **Projector `/stage/[code]`** — QR, grid, canvas race, photo finish, winner.
- **Host** — create a room (1 USDC track rent), start the race, watch the room fill.
- **Assets** — one duck per wallet (egg until the first paid race), part licenses, soulbound podium titles.

`200` is the maximum slot count, never a participant count. The venue population is 100; the demo reports the people who actually joined.

## Architecture

```mermaid
flowchart LR
  Phone[Phone /play] -- REST + JWT --> API
  Stage[Projector /stage] -- Socket.io --> API
  Phone -- Socket.io --> API
  API[Express API<br/>Controllers · Services · Repositories] --> DB[(PostgreSQL<br/>Sequelize)]
  API -- newHeads + tick tx --> Monad[(Monad mainnet · 143)]
  Monad --- Vault[DuckWekVault]
  Monad --- Race[DuckWekRace]
  Monad --- Assets[DuckNFT · PartNFT · TrackNFT · Badge]
  Monad --- USDC[MockUSDC]
```

## Flow

```mermaid
sequenceDiagram
  participant P as Phone
  participant A as API / relayer
  participant V as Vault
  participant R as Race
  P->>A: POST /api/auth/nonce
  A-->>P: EIP-2612 permit typed data
  P->>P: sign once
  P->>A: POST /api/auth/verify -> JWT
  P->>A: create room / join / buy part
  A->>V: permitAndSpend / spend
  V-->>A: ticket, rent, split, license
  A->>R: start + tick every block
  R-->>A: Started(seed, startBlock), Tick(n)
  A-->>P: race:tick (same payload as the stage)
  A->>R: finalize(standingRoot, podium)
  R-->>V: joined() check + Badge.award
  A-->>P: result, settle tx, hatch
```

## Stack

| Layer | Technology |
|---|---|
| Contracts | Solidity 0.8.26, Foundry, OpenZeppelin 5.1.0 |
| Backend | Express 4, TypeScript, Sequelize, PostgreSQL, Socket.io, viem |
| Frontend | Next.js 16, Tailwind 4, RainbowKit/wagmi, socket.io-client |
| Chain | Monad mainnet, chain id `143` (staging: Monad testnet, chain id `10143`) |
| Hosting | Vercel (web), Fly (API, one machine), Supabase (PostgreSQL) |

## Repository

```text
duckwek/
├── smart-contract/   Foundry: src/, test/, script/Deploy.s.sol, export-abi.sh
├── backend/          Express + TypeScript + Sequelize + Socket.io + viem
│   ├── app/Http/     Controllers · Services · Repositories · Requests · Middlewares
│   ├── app/Engine/   Race · Cheers · TrackGeometry
│   ├── app/Chain/    Relayer · JoinBatcher · TypedData · ABIs
│   └── test/         e2e · engine · load
├── frontend/         Next.js 16 phone app and projector stage
├── docs/plans/       approved work plans and the migration playbook
├── docs/design/      design tokens and UI rules
├── FINANCE.md        prices and splits, aligned with the contracts
└── README.md
```

## Contracts

### Mainnet — chain `143` (production, release 1.1)

Deployed 2026-11-29 from the owner wallet. All eight contracts are source-verified on Sourcify (exact match), and `CheckDeploy` printed `OK`.

| Contract | Address |
|---|---|
| USDC (Circle, canonical) | [`0x754704Bc059F8C67012fEd69BC8A327a5aafb603`](https://monadscan.com/address/0x754704Bc059F8C67012fEd69BC8A327a5aafb603) |
| DuckWekRace | [`0xf58e1eEF0F73224deE44D028d4E3d27daB3501A6`](https://monadscan.com/address/0xf58e1eEF0F73224deE44D028d4E3d27daB3501A6) |
| DuckWekVault | [`0x8cCc741dFe958bA1a34878F3babA03Af4b7c940C`](https://monadscan.com/address/0x8cCc741dFe958bA1a34878F3babA03Af4b7c940C) |
| PartNFT | [`0x3c9F144637DC5b5001343A9213b1Fb76F537a5fe`](https://monadscan.com/address/0x3c9F144637DC5b5001343A9213b1Fb76F537a5fe) |
| TrackNFT | [`0x204488318C0E75978B3c851382Aa83f3065a8f5A`](https://monadscan.com/address/0x204488318C0E75978B3c851382Aa83f3065a8f5A) |
| Badge | [`0x1048374232a95123E35fEd7726D1aDa15c8BDBa7`](https://monadscan.com/address/0x1048374232a95123E35fEd7726D1aDa15c8BDBa7) |
| PartRenderer | [`0x03b53A71C5517907006EAb512A31C1eD5a56Ae64`](https://monadscan.com/address/0x03b53A71C5517907006EAb512A31C1eD5a56Ae64) |
| TrackRenderer | [`0xB3185EB1d15D107915e6ecC019c519525545287A`](https://monadscan.com/address/0xB3185EB1d15D107915e6ecC019c519525545287A) |
| BadgeRenderer | [`0x48DAd7F49B7810dDa68771c365775C03C30015aE`](https://monadscan.com/address/0x48DAd7F49B7810dDa68771c365775C03C30015aE) |

Payment token is Circle's canonical USDC on Monad: `symbol()` = `USDC`, 6 decimals, EIP-2612 permit whose `DOMAIN_SEPARATOR` matches name `USDC` and version `2`. The welcome mint is disabled on mainnet; tickets, rent and part licenses are paid with real USDC.

| Deploy step | Transaction |
|---|---|
| TrackNFT | `0xb718f543aca5f20fa2cc942bebbeb35610011c50fddec2fa7af93d9a2e3f275a` |
| PartNFT | `0x62337e53917045432f2754a070bcb578976821480dd1b398a835a02a86f402b4` |
| Badge | `0x3dd734c698b4495cc522c5e5f3b7d2e9c80c8b79b5559dc64352282191181ac4` |
| DuckWekVault | `0xcaf7ec6823009bad89a36bd9afd0eaef648b365896fc4c9bc3db165d94632c3c` |
| DuckWekRace | `0x78663f4d458718b8034c3e59729e4144cc22141b4dcd1b48f0a63eb1c914de8f` |
| PartRenderer | `0x2ad95a79d32b9a89fed8d7e3af3e57760b819526ceba54f22d438c56d295f2c0` |
| TrackRenderer | `0xc3989079552aa61bcac332e10bc28c2e7a91c4e36b28d3e10379ca486b6b44d2` |
| BadgeRenderer | `0x592fd2fc08c9a9cb7a11df98cf32c72390fd04b164d89ea435fac8ccf982a769` |

Seeded at deploy (read back from chain 143), created by and owned by the treasury, 1 USDC each:

| Item | Id | Name |
|---|---|---|
| Track | #1 | Kali Code Sprint |
| Track | #2 | Merapi Ring |
| Part (wings, slot 0) | type 0 | Layangan Wings |
| Part (tail, slot 1) | type 1 | Turbo Tail |
| Part (bill, slot 2) | type 2 | Iron Bill |

Part NFTs are minted when a licence is bought, so `tokenURI` of a part works after the first purchase. Track images are on-chain SVG and readable now. Deploy script: `smart-contract/script/Deploy.s.sol`; the full broadcast is kept locally in `smart-contract/broadcast/Deploy.s.sol/143/`.

#### Retired mainnet contracts (v1, replaced by release 1.1)

| Contract | Address |
|---|---|
| TrackNFT | `0x494E60F463CBBa95E651F51c7D83e340fa727539` |
| PartNFT | `0x8366276CD79FE70Ee5455cA8Df66bEcf330382E8` |
| DuckNFT | `0xaC1E2F2006EBB61E66B98F561AFb31fC6af8dabd` |
| Badge | `0x67876c4a9ebA0ba6C1b7bF1aB77aa3783a1cd10E` |
| DuckWekVault | `0xab02481724D53675762A360f53A1456827Ad37E5` |
| DuckWekRace | `0xAD890644342Da283ADa8dA8785C08f66FD7d9522` |

### Testnet — chain `10143` (staging)

| Contract | Address |
|---|---|
| MockUSDC | `0x13c1E35Da2A4fD71Bc04EB06B67c8a2D49239eFb` |
| TrackNFT | `0x80b70243490Ca3313489eaCE2ED2fe5e49ED46c1` |
| PartNFT | `0x7D81e6C022E071e4cA09ca540F8EBd8Ab32BD1f6` |
| Badge | `0x2fADFccA6aa14179B77a7637B993C19BcE9FD5Be` |
| DuckWekVault | `0xB6A3d1a707073624f89FAB584Ae061559aBB9e34` |
| DuckWekRace | `0x8aAbC84D47034587337E10502A3E508B2a143802` |
| PartRenderer | `0x715d992B2613998E33738D0149688A87B0c7fB2B` |
| TrackRenderer | `0x5f869E2903da959d6A62FC44164E996240887AC3` |
| BadgeRenderer | `0x4893e6BAa3805C16B1D370a863AfD35A32DdE9Ea` |

There is no proxy. The contracts are immutable; a future change is a migration (`docs/plans/0002-mainnet-migration.md`).

## Keys

| Role | Address | Can |
|---|---|---|
| Owner | `0x5617007a51331f4e7241DE852cDc4Bbbe723CAE4` | configure, pause, set the welcome mint |
| Operator / relayer | `0x5C0929120E9ecfFc5E684Da1d0f5101e7d2d4B49` | charge orders, tick, finalize, hatch |
| Treasury | `0xD3ABe6Cb5EAe7B9f57C543151F825AD9149Af2D9` | receive protocol fees (pull) |

Deployer wallet = owner wallet = `0x5617007a51331f4e7241DE852cDc4Bbbe723CAE4` (it deployed all mainnet contracts and is their owner); it is not the relayer. Treasury `0xD3ABe6Cb5EAe7B9f57C543151F825AD9149Af2D9` is also the vault treasury and the creator of the platform tracks and parts. `WELCOME_ENABLED` is a deploy option: `true` on testnet, `false` on mainnet. The owner can turn it off at any time with `setWelcomeEnabled(false)`.

## Quick Start

### Contracts

Mainnet RPC: `https://rpc.monad.xyz` (chain id `143`). Testnet RPC: `https://testnet-rpc.monad.xyz` (chain id `10143`).

```bash
cd smart-contract
forge test

# mainnet (real USDC, no welcome mint)
PRIVATE_KEY=... OPERATOR=0x5C0929120E9ecfFc5E684Da1d0f5101e7d2d4B49 \
TREASURY=0xD3ABe6Cb5EAe7B9f57C543151F825AD9149Af2D9 \
USDC=0x754704Bc059F8C67012fEd69BC8A327a5aafb603 \
  forge script script/Deploy.s.sol:DeployScript --rpc-url https://rpc.monad.xyz --broadcast

# testnet (staging)
PRIVATE_KEY=... OPERATOR=0x... TREASURY=0x... WELCOME_ENABLED=true \
  forge script script/Deploy.s.sol --rpc-url https://testnet-rpc.monad.xyz --broadcast

./script/export-abi.sh
```

### Backend

```bash
cd backend
npm install
cp .env.example .env
# mainnet values (fill JWT_SECRET, OPERATOR_PRIVATE_KEY, PostgreSQL)
# CHAIN_ID=143
# RPC_URL=https://rpc.monad.xyz
# EXPLORER_URL=https://monadscan.com
# RACE=0xAD890644342Da283ADa8dA8785C08f66FD7d9522
# VAULT=0xab02481724D53675762A360f53A1456827Ad37E5
# DUCK_NFT=0xaC1E2F2006EBB61E66B98F561AFb31fC6af8dabd
# MOCK_USDC=0x754704Bc059F8C67012fEd69BC8A327a5aafb603
# BADGE=0x67876c4a9ebA0ba6C1b7bF1aB77aa3783a1cd10E
# USDC_NAME=USDC
# USDC_VERSION=2
# WELCOME_USDC=0
npm run migrate:latest
npm run seed:run
npm run dev
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
# mainnet values
# NEXT_PUBLIC_CHAIN_ID=143
# NEXT_PUBLIC_RPC_URL=https://rpc.monad.xyz
# NEXT_PUBLIC_EXPLORER_URL=https://monadscan.com
# NEXT_PUBLIC_API_URL=http://localhost:8080
# NEXT_PUBLIC_APP_URL=http://localhost:3000
npm run dev
# phone: http://localhost:3000/play
# projector: http://localhost:3000/stage/WEK-XXX
```

## Tests

| Test | Command |
|---|---|
| Contracts | `cd smart-contract && forge test` (60 tests) |
| Engine fairness and cheer | `cd backend && npx ts-node -T test/engine/fairness.test.ts` |
| End to end | `cd backend && npm run test:e2e` |
| Load | `cd backend && N=50 W=200 npm run test:load` |
| Frontend build | `cd frontend && npm run build` |

## Demo

1. Scan the stage QR.
2. Connect once, pay the 0.10 USDC ticket.
3. Race; tap CHEER.
4. Photo finish, podium, soulbound titles.
5. Hatch the duck, withdraw from the Vault.
6. Show one tick transaction, the start transaction and the finalize transaction.

## Proof

Deployment transaction (MockUSDC): `0x10571231ea52998fc37c8cb3775d7149a99989ce0be35685a04c117dd7996719`.

Live race `WEK-J8G` on Monad testnet (explorer: `https://testnet.monadvision.com/tx/<hash>`):

| Step | Transaction |
|---|---|
| Create room | `0x2c1ef557bfc3a072679d16e4d3c8fa884f4ae2a2432dd4dee8311804ec0e4aca` |
| Join batch (2 tickets) | `0x1f8ac114dc3847c2b4f0ef1eb997db183a9635577d0a649a901c66f8f4247405` |
| Start (seed `0x772714905d9ed699506b472e2a4d098ebd16a8e645ebc29cd908a22f1eb2694f`, start block `73723712`) | `0x073008b54a406fa3c0335c27f8ee12fb7f504fb9c6fbc853167844fbf07068e5` |
| Tick step 3 | `0x63150c24447550b98bbd4ab0e8cdc4aa12f650723e8256f2a874f40e048c37d3` |
| Tick step 4 | `0x6565b376278322aa6c254fb63dd3647e3a46fcaa49a088329965140884afa34b` |
| Tick step 6 | `0xdad486ad5ca7ed2b871850e061bd47b882f9c4a7b9bdcfb089d2398fa8307279` |
| Finalize | `0x3dbcba513f310ec85e840d54d803e937d6425e72714510e9592a5bdc5d6e9eba` |
| Hatch duck #1 | `0xeb9f28155b2995254d4ac5dedb950de12dbbb7f5a03099184be521639f049ab4` |

Standing root: `0x5226f30a9abbe27c71d55f89ade57a51b2f8de53dc958d198110c2be30b38600`. Cheer root: `0x9915489080799234d12c818dbd017442406686b38ae33288e035c18102ae4781`.

The replay matched 27 of 27 pushed ticks. Gasless withdraw is covered by the Foundry tests; a live withdraw needs a wallet with Vault earnings (treasury or creator), whose key is not in this repository.
