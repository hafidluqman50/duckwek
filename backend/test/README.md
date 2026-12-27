# Backend tests

All commands run from `backend/`. Offline tests need no network, database or chain. The e2e and load tests talk to a real
deployment and spend test funds.

## Offline (engine)

- `npx ts-node -T -r tsconfig-paths/register test/engine/cheer.test.ts` — cheer log and engine.
- `npx ts-node -T -r tsconfig-paths/register test/engine/fairness.test.ts` — identical stats, one winner.
- `npx ts-node -T -r tsconfig-paths/register test/engine/balance.test.ts` — stats matter, no build is best on both
  platform tracks, cheer is a push. Env: `RACES` (default 300 per track).
- `npx ts-node -T -r tsconfig-paths/register test/engine/rules.test.ts` — part, circuit and name rules, and the power of
  the platform parts.

## Session limit and duration (offline)

- `npx ts-node -T -r tsconfig-paths/register test/session/limit.test.ts` — bounds and defaults of the sign-in limit and duration.

## ABI drift (offline)

- `npx ts-node -T -r tsconfig-paths/register test/e2e/abi.check.ts`

## Audit fixes (plan 0026)

Real services and contracts on a local chain, with the database replaced by memory and an RPC proxy that can lose replies.
Each test needs its own fresh chain: `anvil --port 8545`, then `Deploy.s.sol` with the anvil keys (deployer key 0, operator
key 1, `WELCOME_ENABLED=false`), its output saved as a file.

- `ANVIL_PORT=8545 DEPLOY_LOG=<file> npx ts-node -T -r tsconfig-paths/register test/audit/signIn.test.ts`
  (also `payment.test.ts`, `race.test.ts`, `limits.test.ts`, `market.test.ts`)
- `DOTENV_CONFIG_PATH=.env.staging npx ts-node -T -r dotenv/config -r tsconfig-paths/register test/audit/testnet.e2e.ts`: one
  race on Monad testnet with the staging relayer. It spends test MON and writes to no database.

## Real deployment (e2e)

- `API_URL=http://localhost:8080 RPC_URL=<rpc> npx ts-node -T -r tsconfig-paths/register test/e2e/flow.e2e.ts`
  (also `npm run test:e2e`). Optional: `OPERATOR_ADDRESS`.
- `API_URL=… RPC_URL=… npx ts-node -T -r tsconfig-paths/register test/e2e/cheer.e2e.ts`
- `API_URL=… npx ts-node -T -r tsconfig-paths/register test/e2e/cadence.e2e.ts`. Optional: `LAG`, `EXTRAP`, `TRACK`,
  `TRACE_OUT`, `TRACE_IN`.
- `VAULT=0x… MOCK_USDC=0x… API_URL=… RPC_URL=… npx ts-node -T -r tsconfig-paths/register test/e2e/limit.e2e.ts` — sign-in limit and duration on a real deployment: bounds, permit values, raise and lower replace the session (new wallet, spends about 4 USDC of the welcome balance).
- `PART_NFT=0x… VAULT=0x… MOCK_USDC=0x… API_URL=… RPC_URL=… npx ts-node -T -r tsconfig-paths/register test/e2e/market.e2e.ts`: publish, buy, stop and restart a part, build and rent a circuit, withdraw. New wallets with 0 MON; its items are taken off sale at the end.
- `CREATOR_KEY=0x… TRACK_ID=3 VAULT=0x… MOCK_USDC=0x… API_URL=… RPC_URL=… npx ts-node -T -r tsconfig-paths/register test/e2e/withdraw.e2e.ts`
- `DOTENV_CONFIG_PATH=.env.staging npx ts-node -T -r tsconfig-paths/register test/e2e/catalog.sync.ts` reads the catalog
  from the chain into the database the env points at.

## Load test

- `API_URL=http://localhost:8080 RPC_URL=<rpc> N=200 W=200 npx ts-node -T -r tsconfig-paths/register test/load/loadtest.ts`
  (also `npm run test:load`). Optional: `TRACK`, `CONCURRENCY`.
