import { decodeErrorResult, encodeFunctionData, keccak256, parseEventLogs, parseSignature, stringToHex, type Abi, type Address, type Hex } from 'viem'
import { env } from '@config/env'
import { addresses, operator, publicClient, sendClient, txUrl } from './Contracts'
import { partNftAbi, raceAbi, trackNftAbi, vaultAbi } from './abis'

export interface TxResult {
  hash: Hex
  url: string
  blockNumber: number
  gasUsed: bigint
  logs: any[]
}

export interface SignedTransaction {
  hash: Hex
  nonce: number
}

export type OnSigned = (signed: SignedTransaction) => Promise<void>

export interface TickResult {
  step: number
  hash: Hex
  includedBlock: number
  gasLimit: number
  durationMs: number
}

export interface LoadoutArg {
  template: number
  partBySlot: readonly [number, number, number]
}
export const NO_PART = 0xffff
export const EMPTY_LOADOUT: LoadoutArg = { template: 0, partBySlot: [NO_PART, NO_PART, NO_PART] }

export interface OrderArg {
  payer: Address
  kind: number
  ref: bigint
  roomKey: Hex
  loadout: LoadoutArg
  amount: bigint
  salt: bigint
}

export interface CreatePartArg {
  creator: Address
  name: string
  price: bigint
  slot: number
  color: number
  stats: Record<string, number>
  drawing: Hex
}

export interface CreateTrackArg {
  creator: Address
  name: string
  segments: Hex
  laps: number
  rent: bigint
  nonce: bigint
  deadline: bigint
}

export interface SignedChange {
  signer: Address
  id: bigint
  nonce: bigint
  deadline: bigint
  signature: Hex
}

export interface PermitArg {
  value: bigint
  deadline: bigint
  v: number
  r: Hex
  s: Hex
}
export const NO_PERMIT: PermitArg = { value: 0n, deadline: 0n, v: 0, r: `0x${'0'.repeat(64)}`, s: `0x${'0'.repeat(64)}` }

export const toPermitArg = (value: bigint, deadline: bigint, signature: Hex): PermitArg => {
  const parsed = parseSignature(signature)

  return { value, deadline, v: Number(parsed.v ?? BigInt(27 + (parsed.yParity ?? 0))), r: parsed.r, s: parsed.s }
}

const GAS_MARGIN = 110n
const JOIN_BATCH_EXTRA_GAS = 60_000n
const JOIN_GAS_MARGIN = 120n
const MAX_JOIN_GAS = 1_000_000n
const FEES = { maxFeePerGas: 150_000_000_000n, maxPriorityFeePerGas: 2_000_000_000n }

export const revertReason = (data: Hex): string => {
  try {
    return decodeErrorResult({ abi: vaultAbi, data }).errorName
  } catch {
    return 'reverted'
  }
}

export class UnknownOutcomeError extends Error {
  constructor(public hash: Hex) {
    super('The network did not confirm in time')
  }
}

const CONFIRM_TIMEOUT_MS = 20_000
const CONFIRM_POLL_MS = 400
const DROPPED_POLLS = 5
const SYNC_TIMEOUT_CODE = 4
const FINISHED_STATUS = 3
const OPEN_STATUS = 1

const rpcCodeOf = (error: unknown): number | null => {
  for (let current = error as any; current; current = current.cause) if (typeof current.code === 'number') return current.code

  return null
}

const isSuccess = (receipt: any): boolean => receipt.status === '0x1' || receipt.status === 'success'

const toTxResult = (receipt: any): TxResult => ({
  hash: receipt.transactionHash as Hex,
  url: txUrl(receipt.transactionHash),
  blockNumber: Number(receipt.blockNumber),
  gasUsed: BigInt(receipt.gasUsed),
  logs: (receipt.logs || []) as any[],
})

class Relayer {
  private nonce: number | null = null
  private nonceLock: Promise<unknown> = Promise.resolve()

  private takeNonce(): Promise<number> {
    const nextNonce = this.nonceLock.then(async () => {
      if (this.nonce === null) this.nonce = await publicClient.getTransactionCount({ address: operator.address, blockTag: 'pending' })

      return this.nonce++
    })
    this.nonceLock = nextNonce.catch(() => undefined)

    return nextNonce
  }

  private resync(): void {
    this.nonce = null
  }

  private async sendTx(to: Address, data: Hex, gas: bigint, onSigned?: OnSigned, sendsOnce = false): Promise<{ succeeded: boolean; transaction: TxResult }> {
    const nonce = await this.takeNonce()

    try {
      const raw = await operator.signTransaction({ type: 'eip1559', chainId: env.chainId, to, data, gas, nonce, value: 0n, ...FEES } as any)

      if (onSigned) await onSigned({ hash: keccak256(raw as Hex), nonce })

      const receipt = await this.sendAndConfirm(raw as Hex, nonce, sendsOnce)

      return { succeeded: isSuccess(receipt), transaction: toTxResult(receipt) }
    } catch (error) {
      this.resync()

      throw error
    }
  }

  private async sendAndConfirm(raw: Hex, nonce: number, sendsOnce: boolean): Promise<any> {
    try {
      const receipt = await sendClient.request({ method: 'eth_sendRawTransactionSync', params: [raw] } as any)

      return receipt ?? (await this.waitForReceipt(keccak256(raw)))
    } catch (error) {
      const code = rpcCodeOf(error)

      if (error instanceof UnknownOutcomeError) throw error

      if (code === null || code === SYNC_TIMEOUT_CODE) return this.waitForReceipt(keccak256(raw))

      const receipt = sendsOnce ? await this.receiptUnlessDropped(keccak256(raw), nonce) : null

      if (!receipt) throw error

      return receipt
    }
  }

  private async receiptUnlessDropped(hash: Hex, nonce: number): Promise<any | null> {
    const startedAt = Date.now()
    let droppedPolls = 0

    while (Date.now() - startedAt < CONFIRM_TIMEOUT_MS) {
      const isNonceSpent = await this.isNonceSpent(nonce).catch(() => false)
      const receipt = await sendClient.request({ method: 'eth_getTransactionReceipt', params: [hash] } as any).catch(() => undefined)

      if (receipt) return receipt

      droppedPolls = isNonceSpent && receipt === null ? droppedPolls + 1 : 0

      if (droppedPolls >= DROPPED_POLLS) return null

      await new Promise((resolve) => setTimeout(resolve, CONFIRM_POLL_MS))
    }

    throw new UnknownOutcomeError(hash)
  }

  private async waitForReceipt(hash: Hex): Promise<any> {
    const startedAt = Date.now()

    while (Date.now() - startedAt < CONFIRM_TIMEOUT_MS) {
      const receipt = await sendClient.request({ method: 'eth_getTransactionReceipt', params: [hash] } as any).catch(() => null)

      if (receipt) return receipt

      await new Promise((resolve) => setTimeout(resolve, CONFIRM_POLL_MS))
    }

    throw new UnknownOutcomeError(hash)
  }

  async findTransaction(hash: Hex): Promise<{ succeeded: boolean; transaction: TxResult } | null> {
    const receipt = await publicClient.request({ method: 'eth_getTransactionReceipt', params: [hash] } as any)

    return receipt ? { succeeded: isSuccess(receipt), transaction: toTxResult(receipt) } : null
  }

  async isNonceSpent(nonce: number): Promise<boolean> {
    return (await publicClient.getTransactionCount({ address: operator.address, blockTag: 'latest' })) > nonce
  }

  async write(label: string, to: Address, abi: Abi, functionName: string, args: unknown[], options: { extraGas?: bigint; onSigned?: OnSigned; sendsOnce?: boolean } = {}): Promise<TxResult> {
    let lastError: unknown

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await publicClient.simulateContract({ account: operator, address: to, abi, functionName, args, ...FEES } as any)
        const estimatedGas = await publicClient.estimateContractGas({ account: operator, address: to, abi, functionName, args, ...FEES } as any)
        const { succeeded, transaction } = await this.sendTx(to, encodeFunctionData({ abi, functionName, args } as any), (estimatedGas * GAS_MARGIN) / 100n + (options.extraGas ?? 0n), options.onSigned, options.sendsOnce)

        if (!succeeded) throw new Error(`reverted ${transaction.hash}`)

        console.log(`[chain] ${label} ok ${transaction.hash} gas=${transaction.gasUsed}`)

        return transaction
      } catch (error) {
        lastError = error

        if (error instanceof UnknownOutcomeError) {
          console.error(`[chain] ${label} outcome unknown ${error.hash}`)

          break
        }

        const message = (error as any)?.shortMessage || (error as Error)?.message
        console.warn(`[chain] ${label} attempt ${attempt} failed: ${message}`)

        if (/revert|WrongStatus|BadKind|RoomKeyUsed|LengthMismatch|BatchTooLarge|DuplicatePodium|NotOperator|WrongAmount|NotEnoughGas|AlreadyJoined|RoomFull|BadSignature|NonceUsed|Expired|BadSegments|BadName|BadLaps|RentTooLow|Unchanged/i.test(message)) break

        await new Promise((resolve) => setTimeout(resolve, 400 * attempt))
      }
    }

    throw lastError
  }

  createRoom(order: OrderArg, permit: PermitArg, onSigned: OnSigned): Promise<TxResult> {
    return this.write('createRoom', addresses.race, raceAbi, 'createRoom', [order, permit], { onSigned, sendsOnce: true })
  }

  chainRoomIdOf(transaction: TxResult): number {
    const event = parseEventLogs({ abi: raceAbi, logs: transaction.logs, eventName: 'RoomCreated' })[0]

    if (!event) throw new Error('RoomCreated event not found in the createRoom receipt')

    return Number(event.args.roomId)
  }

  async estimateJoinGas(order: OrderArg, permit: PermitArg): Promise<bigint> {
    const withPermit = permit.deadline !== 0n
    const estimatedGas = await publicClient.estimateContractGas({ account: addresses.race, address: addresses.vault, abi: vaultAbi, functionName: withPermit ? 'permitAndSpend' : 'spend', args: withPermit ? [order, permit] : [order] } as any)

    if (estimatedGas > MAX_JOIN_GAS) throw new Error('This wallet needs too much gas to join')

    return (estimatedGas * JOIN_GAS_MARGIN) / 100n
  }

  joinBatch(chainRoomId: number, orders: OrderArg[], permits: PermitArg[], joinGas: bigint, onSigned: OnSigned): Promise<TxResult> {
    return this.write(`joinBatch(${orders.length})`, addresses.race, raceAbi, 'joinBatch', [BigInt(chainRoomId), orders, permits, joinGas], { extraGas: JOIN_BATCH_EXTRA_GAS, onSigned, sendsOnce: true })
  }

  joinResults(transaction: TxResult): { joined: Set<string>; failed: Map<string, string> } {
    const joined = new Set<string>()
    const failed = new Map<string, string>()

    for (const event of parseEventLogs({ abi: raceAbi, logs: transaction.logs })) {
      if (event.eventName === 'Joined') joined.add((event.args.player as Address).toLowerCase())
      else if (event.eventName === 'JoinFailed') failed.set((event.args.player as Address).toLowerCase(), revertReason(event.args.reason))
    }

    return { joined, failed }
  }

  private async roomOnChain(chainRoomId: number): Promise<{ status: number; endBlock: number }> {
    const [status, , , endBlock] = (await publicClient.readContract({ address: addresses.race, abi: raceAbi, functionName: 'rooms', args: [BigInt(chainRoomId)] })) as unknown as [number, bigint, number, number]

    return { status, endBlock }
  }

  async isRoomOpen(chainRoomId: number): Promise<boolean> {
    return (await this.roomOnChain(chainRoomId)).status === OPEN_STATUS
  }

  private async findFinalize(chainRoomId: number): Promise<TxResult | null> {
    const room = await this.roomOnChain(chainRoomId)

    if (room.status !== FINISHED_STATUS) return null

    const logs = await publicClient.getLogs({ address: addresses.race, fromBlock: BigInt(room.endBlock), toBlock: BigInt(room.endBlock) })
    const event = parseEventLogs({ abi: raceAbi, logs, eventName: 'Finalized' }).find((finalized) => Number(finalized.args.roomId) === chainRoomId)

    if (!event) throw new Error(`Finalized event of room ${chainRoomId} not found in block ${room.endBlock}`)

    return (await this.findTransaction(event.transactionHash))?.transaction ?? null
  }

  async start(chainRoomId: number, players: number, participantsRoot: Hex, engineVersion: Hex): Promise<{ tx: TxResult; seed: Hex; startBlock: number }> {
    const transaction = await this.write('start', addresses.race, raceAbi, 'start', [BigInt(chainRoomId), players, participantsRoot, engineVersion])
    const event = parseEventLogs({ abi: raceAbi, logs: transaction.logs, eventName: 'Started' })[0]

    if (!event) throw new Error('Started event not found in the start receipt')

    return { tx: transaction, seed: event.args.seed, startBlock: Number(event.args.startBlock) }
  }

  async finalize(chainRoomId: number, standingRoot: Hex, podium: [Address, Address, Address]): Promise<TxResult> {
    const recorded = await this.findFinalize(chainRoomId)

    return recorded ?? this.write('finalize', addresses.race, raceAbi, 'finalize', [BigInt(chainRoomId), standingRoot, podium])
  }

  buyPart(order: OrderArg, permit: PermitArg, onSigned: OnSigned): Promise<TxResult> {
    const withPermit = permit.deadline !== 0n

    return this.write('buyPart', addresses.vault, vaultAbi, withPermit ? 'permitAndSpend' : 'spend', withPermit ? [order, permit] : [order], { onSigned, sendsOnce: true })
  }

  licenseTokenIdOf(transaction: TxResult): string {
    const event = parseEventLogs({ abi: vaultAbi, logs: transaction.logs, eventName: 'PartPurchased' })[0]

    if (!event) throw new Error('PartPurchased event not found in the receipt')

    return String(event.args.tokenId)
  }

  achievements(transaction: TxResult): { address: string; kind: number }[] {
    return parseEventLogs({ abi: raceAbi, logs: transaction.logs, eventName: 'AchievementAwarded' }).map((event) => ({ address: String(event.args.player).toLowerCase(), kind: Number(event.args.kind) }))
  }

  withdraw(withdrawal: { owner: Address; to: Address; amount: bigint; nonce: bigint; deadline: bigint }, signature: Hex, onSigned: OnSigned): Promise<TxResult> {
    return this.write('withdraw', addresses.vault, vaultAbi, 'withdrawWithSig', [withdrawal, signature], { onSigned, sendsOnce: true })
  }

  createCreatorPart(part: CreatePartArg, onSigned: OnSigned): Promise<TxResult> {
    const keys = Object.keys(part.stats).map((key) => stringToHex(key, { size: 32 }))

    return this.write('createCreatorPart', addresses.parts, partNftAbi, 'createCreatorPart', [part.creator, part.name, part.price, part.slot, part.color, keys, Object.values(part.stats), part.drawing], { onSigned, sendsOnce: true })
  }

  partCreatedBy(transaction: TxResult): { typeId: number; tokenId: string } {
    const created = parseEventLogs({ abi: partNftAbi, logs: transaction.logs, eventName: 'PartTypeCreated' })[0]
    const licensed = parseEventLogs({ abi: partNftAbi, logs: transaction.logs, eventName: 'PartLicensed' })[0]

    if (!created || !licensed) throw new Error('PartTypeCreated or PartLicensed event not found in the receipt')

    return { typeId: Number(created.args.typeId), tokenId: String(licensed.args.tokenId) }
  }

  createCreatorTrack(track: CreateTrackArg, signature: Hex, onSigned: OnSigned): Promise<TxResult> {
    return this.write('createCreatorTrack', addresses.tracks, trackNftAbi, 'createCreatorTrack', [track.creator, track.name, track.segments, track.laps, track.rent, track.nonce, track.deadline, signature], { onSigned, sendsOnce: true })
  }

  trackIdOf(transaction: TxResult): number {
    const event = parseEventLogs({ abi: trackNftAbi, logs: transaction.logs, eventName: 'TrackCreated' })[0]

    if (!event) throw new Error('TrackCreated event not found in the receipt')

    return Number(event.args.id)
  }

  setPartActive(change: SignedChange, active: boolean, onSigned: OnSigned): Promise<TxResult> {
    return this.write('setPartActive', addresses.parts, partNftAbi, 'setActiveWithSig', [change.signer, change.id, active, change.nonce, change.deadline, change.signature], { onSigned, sendsOnce: true })
  }

  setTrackActive(change: SignedChange, active: boolean, onSigned: OnSigned): Promise<TxResult> {
    return this.write('setTrackActive', addresses.tracks, trackNftAbi, 'setActiveWithSig', [change.signer, change.id, active, change.nonce, change.deadline, change.signature], { onSigned, sendsOnce: true })
  }

  setTrackRent(change: SignedChange, rent: bigint, onSigned: OnSigned): Promise<TxResult> {
    return this.write('setTrackRent', addresses.tracks, trackNftAbi, 'setRentWithSig', [change.signer, change.id, rent, change.nonce, change.deadline, change.signature], { onSigned, sendsOnce: true })
  }

  async tick(chainRoomId: number): Promise<TickResult | null> {
    const startedAt = Date.now()
    const data = encodeFunctionData({ abi: raceAbi, functionName: 'tick', args: [BigInt(chainRoomId)] })

    try {
      const { succeeded, transaction } = await this.sendTx(addresses.race, data, env.tickGas)

      if (!succeeded) {
        console.warn(`[chain] tick reverted room=${chainRoomId} tx=${transaction.hash}`)

        return null
      }

      const event = parseEventLogs({ abi: raceAbi, logs: transaction.logs, eventName: 'Tick' })[0]

      if (!event) {
        console.warn(`[chain] tick without Tick log room=${chainRoomId} tx=${transaction.hash}`)

        return null
      }

      return { step: Number(event.args.n), hash: transaction.hash, includedBlock: transaction.blockNumber, gasLimit: Number(env.tickGas), durationMs: Date.now() - startedAt }
    } catch (error) {
      console.warn(`[chain] tick failed room=${chainRoomId}:`, (error as any)?.shortMessage || (error as Error)?.message)

      return null
    }
  }
}

export const relayer = new Relayer()
