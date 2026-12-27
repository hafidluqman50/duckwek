import fs from 'node:fs'
import http from 'node:http'
import { createPublicClient, createWalletClient, encodeFunctionData, http as httpTransport, parseAbi, type Address, type Hex } from 'viem'
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from 'viem/accounts'
import { createRepositories } from './repositories'

const ANVIL_URL = `http://127.0.0.1:${process.env.ANVIL_PORT || 8545}`
const OWNER: Address = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'
export const OPERATOR: Address = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'
const OPERATOR_KEY = '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d'
export const RPC_SECRET = 'SECRET-API-KEY'
export const USDC = 1_000_000n
export const TICKET = '100000'
export const RENT = '1000000'

const SYNC_TIMEOUT = { code: 4, message: 'The transaction was added to the mempool but was not processed in time' }
const usdcAbi = parseAbi(['function mint(address,uint256)', 'function balanceOf(address) view returns (uint256)', 'function approve(address,uint256)'])

export const network = { isRateLimited: false, lostSyncReplies: 0, brokenReplies: 0, badGateways: 0, hiddenReceipts: false }

export const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

const callAnvil = async (method: string, params: unknown[]): Promise<any> => {
  const response = await fetch(ANVIL_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })

  return response.json()
}

const sendSync = async (params: unknown[]): Promise<any> => {
  const sent = await callAnvil('eth_sendRawTransaction', params)

  if (sent.error) return sent

  for (let attempt = 0; attempt < 200; attempt++) {
    const receipt = await callAnvil('eth_getTransactionReceipt', [sent.result])

    if (receipt.result) return receipt

    await sleep(10)
  }

  throw new Error('anvil did not mine the transaction')
}

const answer = async (call: any): Promise<{ status: number; body: any }> => {
  if (network.isRateLimited) return { status: 429, body: { error: 'rate limited' } }

  if (call.method === 'eth_getTransactionReceipt' && network.hiddenReceipts) return { status: 200, body: { result: null } }

  if (call.method !== 'eth_sendRawTransactionSync') return { status: 200, body: await callAnvil(call.method, call.params) }

  const receipt = await sendSync(call.params)

  if (network.badGateways > 0) {
    network.badGateways--

    return { status: 502, body: 'bad gateway' }
  }

  if (network.lostSyncReplies > 0) {
    network.lostSyncReplies--

    return { status: 200, body: { error: SYNC_TIMEOUT } }
  }

  if (network.brokenReplies > 0) {
    network.brokenReplies--

    return { status: 200, body: { error: { code: -32603, message: 'internal error' } } }
  }

  return { status: 200, body: receipt }
}

const rpcProxy = http.createServer(async (request, response) => {
  let text = ''

  for await (const chunk of request) text += chunk

  const call = JSON.parse(text)
  const { status, body } = await answer(call)
  response.writeHead(status, { 'content-type': 'application/json' })
  response.end(typeof body === 'string' ? body : JSON.stringify({ jsonrpc: '2.0', ...body, id: call.id }))
})

const listen = (): Promise<number> => new Promise((resolve) => rpcProxy.listen(0, '127.0.0.1', () => resolve((rpcProxy.address() as any).port)))

const deployedAddress = (log: string, name: string): string => {
  const match = new RegExp(`\\b${name}=(0x[0-9a-fA-F]{40})`).exec(log)

  if (!match) throw new Error(`${name} not found in DEPLOY_LOG`)

  return match[1]
}

const setEnvironment = (rpcPort: number): void => {
  const log = fs.readFileSync(process.env.DEPLOY_LOG!, 'utf8')
  const contracts = Object.fromEntries(['RACE', 'VAULT', 'BADGE', 'PART_NFT', 'TRACK_NFT'].map((name) => [name, deployedAddress(log, name)]))

  Object.assign(process.env, contracts, {
    MOCK_USDC: deployedAddress(log, 'USDC'),
    JWT_SECRET: 'local-test',
    CORS_ORIGINS: 'http://localhost:3000',
    CHAIN_ID: '31337',
    RPC_URL: `http://127.0.0.1:${rpcPort}/v2/${RPC_SECRET}`,
    EXPLORER_URL: 'http://localhost',
    OPERATOR_PRIVATE_KEY: OPERATOR_KEY,
    PGHOST: '127.0.0.1',
    PGPORT: '1',
    COUNTDOWN_SEC: '1',
    TICK_INTERVAL_MS: '60',
    TICK_GAS: '100000',
  })
}

export async function setup(chain: 'local' | 'configured' = 'local') {
  if (chain === 'local') setEnvironment(await listen())

  const { AuthService } = await import('@Services/Auth/AuthService')
  const { OrderService } = await import('@Services/Order/OrderService')
  const { ShopService } = await import('@Services/Shop/ShopService')
  const { MarketNames } = await import('@Services/Shop/MarketNames')
  const { CircuitService } = await import('@Services/Circuit/CircuitService')
  const { RaceService } = await import('@Services/Race/RaceService')
  const { WithdrawService } = await import('@Services/Withdraw/WithdrawService')
  const { RoomService } = await import('@Services/Room/RoomService')
  const { AuthNonceDTO } = await import('@DTOs/AuthNonceDTO')
  const { AuthVerifyDTO } = await import('@DTOs/AuthVerifyDTO')
  const { OrderCreateDTO } = await import('@DTOs/OrderCreateDTO')

  const { tables, ...fakes } = createRepositories()
  const repositories = fakes as any
  const authService = new AuthService(repositories.playerRepository, repositories.authNonceRepository)
  const marketNames = new MarketNames(repositories.paymentRepository, repositories.catalogRepository)
  const shopService = new ShopService(repositories.paymentRepository, repositories.catalogRepository, repositories.duckRepository, repositories.roomRepository, repositories.catalogSync, marketNames)
  const circuitService = new CircuitService(repositories.paymentRepository, repositories.catalogSync, marketNames)
  const orderService = new OrderService(repositories.paymentRepository, repositories.roomRepository, repositories.catalogRepository, repositories.duckRepository, repositories.authNonceRepository, repositories.playerRepository, shopService, circuitService)
  const withdrawService = new WithdrawService(repositories.paymentRepository)
  const roomService = new RoomService(repositories.roomRepository, repositories.duckRepository, {} as any)
  const createRaceService = () => new RaceService(repositories.roomRepository, repositories.raceRepository, repositories.duckRepository, repositories.catalogRepository, roomService, repositories.paymentRepository)
  const client = createPublicClient({ transport: httpTransport(chain === 'local' ? ANVIL_URL : process.env.RPC_URL) })
  const usdc = process.env.MOCK_USDC as Address
  let ownerLock: Promise<unknown> = Promise.resolve()

  const sendAs = async (from: Address, data: Hex): Promise<void> => {
    await callAnvil('anvil_impersonateAccount', [from])
    await callAnvil('anvil_setBalance', [from, '0x8ac7230489e80000'])
    const sent = await callAnvil('eth_sendTransaction', [{ from, to: usdc, data }])

    if (sent.error) throw new Error(sent.error.message)

    await client.waitForTransactionReceipt({ hash: sent.result, pollingInterval: 20 })
  }

  const mint = (to: Address, amount: bigint) => (ownerLock = ownerLock.then(() => sendAs(OWNER, encodeFunctionData({ abi: usdcAbi, functionName: 'mint', args: [to, amount] }))))
  const revokeAllowance = (from: Address) => sendAs(from, encodeFunctionData({ abi: usdcAbi, functionName: 'approve', args: [process.env.VAULT as Address, 0n] }))
  const balanceOf = (address: Address) => client.readContract({ address: usdc, abi: usdcAbi, functionName: 'balanceOf', args: [address] })

  const typeCount = () => client.readContract({ address: process.env.PART_NFT as Address, abi: parseAbi(['function typeCount() view returns (uint256)']), functionName: 'typeCount' })

  const requestSession = (address: Address, limit = 5n * USDC, duration = 86_400): Promise<{ session: any; requestId: string }> =>
    authService.nonce(new AuthNonceDTO({ address, limit: String(limit), duration } as any)) as any

  const signSession = (account: PrivateKeyAccount, session: any) => {
    const { value, nonce, deadline, ...parties } = session.message

    return account.signTypedData({ ...session, message: { ...parties, value: BigInt(value), nonce: BigInt(nonce), deadline: BigInt(deadline) } })
  }

  const verifySession = (address: Address, signature: string, requestId: string) => authService.verify(new AuthVerifyDTO({ address, signature, requestId }))

  const signIn = async (account: PrivateKeyAccount, limit?: bigint) => {
    const { session, requestId } = await requestSession(account.address, limit)
    const signature = await signSession(account, session)

    return { ...(await verifySession(account.address, signature, requestId)), signature }
  }

  const newPlayer = async (amount: bigint): Promise<PrivateKeyAccount> => {
    const account = privateKeyToAccount(generatePrivateKey())

    if (amount) await mint(account.address, amount)

    await signIn(account)

    return account
  }

  const pay = (payer: Address, body: Record<string, unknown>): Promise<any> => orderService.create(new OrderCreateDTO({ payer, ...body } as any))
  const openRoom = (payer: Address, shownPrice = RENT) => pay(payer, { kind: 'create_room', trackId: 1, roomName: 'Room', maxDucks: 20, fillBots: true, shownPrice })
  const join = (payer: Address, roomCode: string) => pay(payer, { kind: 'join_room', roomCode, shownPrice: TICKET })
  const buyPart = (payer: Address, partTypeId = 1) => pay(payer, { kind: 'buy_part', partTypeId })

  const newRoom = async () => {
    const host = await newPlayer(5n * USDC)
    const { roomCode } = await openRoom(host.address)

    return { code: roomCode as string, host: host.address.toLowerCase() }
  }

  const spendOperatorNonce = async () => {
    const hash = await createWalletClient({ account: privateKeyToAccount(OPERATOR_KEY), transport: httpTransport(ANVIL_URL) }).sendTransaction({ chain: null, to: OWNER, value: 0n })

    await client.waitForTransactionReceipt({ hash, pollingInterval: 20 })
  }

  const withdraw = async (account: PrivateKeyAccount) => {
    const parties = { owner: account.address.toLowerCase() as Address, to: account.address }
    const { withdrawal, typedData } = (await withdrawService.prepare(parties as any)) as any
    const amounts = { amount: BigInt(withdrawal.amount), nonce: BigInt(withdrawal.nonce), deadline: BigInt(withdrawal.deadline) }
    const signature = await account.signTypedData({ ...typedData, message: { ...typedData.message, ...amounts } })

    return withdrawService.submit({ owner: parties.owner, signature, withdrawal: { ...withdrawal, ...amounts } } as any)
  }

  const roomRow = (code: string) => tables.rooms.find((room) => room.code === code)!

  return { tables, repositories, client, authService, orderService, shopService, circuitService, raceService: createRaceService(), createRaceService, mint, revokeAllowance, balanceOf, typeCount, requestSession, signSession, verifySession, signIn, newPlayer, openRoom, join, buyPart, newRoom, roomRow, spendOperatorNonce, withdraw }
}

export const failureOf = (attempt: Promise<unknown>): Promise<string> => attempt.then(() => 'accepted', (error: Error) => error.message)

export async function waitUntil(description: string, isReached: () => boolean, timeoutMs = 25_000): Promise<void> {
  const startedAt = Date.now()

  while (!isReached()) {
    if (Date.now() - startedAt > timeoutMs) throw new Error(`timed out: ${description}`)

    await sleep(50)
  }
}

export const run = (name: string, test: () => Promise<void>): void => {
  test().then(
    () => {
      console.log(`PASS ${name}`)
      process.exit(0)
    },
    (error) => {
      console.error(`FAIL ${name}`, error)
      process.exit(1)
    },
  )
}
