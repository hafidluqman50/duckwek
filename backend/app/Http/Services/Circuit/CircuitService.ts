import crypto from 'crypto'
import { keccak256, stringToHex, verifyTypedData } from 'viem'
import { relayer, UnknownOutcomeError, type TxResult } from '@Chain/Relayer'
import { canOpenRooms } from '@Chain/RelayerHealth'
import { createTrackTypes, jsonify, trackDomain } from '@Chain/TypedData'
import { isReservedName, layoutProblem, NAME_PATTERN, type LayoutProblem } from '@Engine/CircuitRules'
import { bytesOf } from '@Engine/Segments'
import { PaymentRepository } from '@Repositories/Payment/PaymentRepository'
import type { MarketNames } from '@Services/Shop/MarketNames'
import type { CatalogSync } from '@Services/Shop/ShopService'
import { CircuitCheckDTO, CircuitPrepareDTO, CircuitSubmitDTO } from '@DTOs/CircuitDTO'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { ConflictException } from '@Exceptions/ConflictException'
import { Payment } from '@Models/Payment'

const DAY_MS = 24 * 60 * 60_000
const MAX_CIRCUITS_PER_DAY = 3
const SIGNATURE_LIFETIME_S = 14 * 24 * 60 * 60
const MIN_RENT = 100_000n
const MAX_RENT = 100_000_000n
const PROMISE_VERSION = 1
const PROBLEM_TEXT: Record<LayoutProblem, string> = {
  open: 'The road does not close, change it a bit',
  size: 'The circuit must be 1.0 to 4.1 km long',
  touch: 'Two roads touch, move them apart',
  sharp: 'One corner is too sharp',
  laps: 'Too many laps for this circuit',
  real_circuit: 'Looks like a real circuit. Change it a bit',
}

export class CircuitService {
  private publishing = new Set<string>()

  constructor(
    public paymentRepository: PaymentRepository,
    public catalogSync: CatalogSync,
    public marketNames: MarketNames,
  ) {}

  public check(circuit: CircuitCheckDTO): { problem: LayoutProblem | null } {
    return { problem: layoutProblem(bytesOf(circuit.segments), circuit.laps) }
  }

  private async assertAllowed(circuit: CircuitPrepareDTO): Promise<void> {
    if (!NAME_PATTERN.test(circuit.name)) throw new BadRequestException('Use 1 to 32 plain letters and numbers for the name, without < > & " \' \\')

    if (isReservedName(circuit.name)) throw new BadRequestException('That name belongs to a real circuit, series or person. Pick your own')

    await this.marketNames.assertFree(circuit.name)

    if (circuit.rent < MIN_RENT || circuit.rent > MAX_RENT) throw new BadRequestException('The rent must be 0.10 to 100 USDC')

    if ((await this.paymentRepository.publishedSince(circuit.creator, 'create_track', DAY_MS)) >= MAX_CIRCUITS_PER_DAY) throw new BadRequestException('You can publish 3 circuits a day. Come back tomorrow')

    const problem = layoutProblem(bytesOf(circuit.segments), circuit.laps)

    if (problem) throw new BadRequestException(PROBLEM_TEXT[problem])
  }

  private typedDataOf(circuit: CircuitPrepareDTO, nonce: bigint, deadline: bigint) {
    return {
      domain: trackDomain(),
      types: createTrackTypes,
      primaryType: 'CreateTrack',
      message: { creator: circuit.creator, nameHash: keccak256(stringToHex(circuit.name)), segmentsHash: keccak256(circuit.segments), laps: circuit.laps, rent: circuit.rent, nonce, deadline },
    } as const
  }

  public async prepare(circuit: CircuitPrepareDTO) {
    await this.assertAllowed(circuit)

    const nonce = BigInt('0x' + crypto.randomBytes(8).toString('hex'))
    const deadline = BigInt(Math.floor(Date.now() / 1000) + SIGNATURE_LIFETIME_S)

    return jsonify({ nonce, deadline, typedData: this.typedDataOf(circuit, nonce, deadline) })
  }

  public async submit(circuit: CircuitSubmitDTO): Promise<{ tx: string; url: string; trackId: number }> {
    if (this.publishing.has(circuit.creator)) throw new ConflictException('Your circuit is being published')

    this.publishing.add(circuit.creator)

    try {
      return await this.submitOnce(circuit)
    } finally {
      this.publishing.delete(circuit.creator)
    }
  }

  private async submitOnce(circuit: CircuitSubmitDTO): Promise<{ tx: string; url: string; trackId: number }> {
    const typedData = this.typedDataOf(circuit, circuit.nonce, circuit.deadline)
    const signatureMatches = await verifyTypedData({ address: circuit.creator, ...typedData, signature: circuit.signature }).catch(() => false)

    if (!signatureMatches) throw new BadRequestException('Signature does not match your wallet')

    await this.assertAllowed(circuit)

    if (!canOpenRooms()) throw new BadRequestException('New circuits are paused for a moment, try again later')

    const payment = await this.paymentRepository.create({
      kind: 'create_track',
      payer: circuit.creator,
      amount: '0',
      nonce: circuit.nonce.toString(),
      deadline: circuit.deadline.toString(),
      status: 'pending',
      meta: { label: `Built · ${circuit.name}`, name: circuit.name, segments: circuit.segments, laps: circuit.laps, rent: circuit.rent.toString(), signature: circuit.signature, promiseVersion: PROMISE_VERSION, promisedAt: new Date().toISOString() },
    })
    await this.marketNames.claim(payment, circuit.name)
    let transaction: TxResult

    try {
      transaction = await relayer.createCreatorTrack(circuit, circuit.signature, ({ hash, nonce }) => this.paymentRepository.markSigned(payment, hash, nonce))
    } catch (error) {
      return this.fail(payment, error)
    }

    return { tx: transaction.hash, url: transaction.url, ...(await this.completePublish(payment, transaction)) }
  }

  public async completePublish(payment: Payment, transaction: TxResult): Promise<{ trackId: number }> {
    const trackId = relayer.trackIdOf(transaction)
    await this.catalogSync.syncTrack(trackId)
    await this.paymentRepository.confirm(payment, transaction.hash)

    return { trackId }
  }

  private async fail(payment: Payment, error: unknown): Promise<never> {
    if (error instanceof UnknownOutcomeError) throw new ConflictException('Still being confirmed. It will show up in My shop')

    const message = (error as any)?.shortMessage || (error as Error).message
    await this.paymentRepository.fail(payment, message)
    console.error(`[circuit] ${payment.id} of ${payment.payer} failed: ${message}`)

    throw new BadRequestException('It did not go through. Nothing was changed, try again')
  }
}
