import crypto from 'crypto'
import { verifyTypedData, type Address, type Hex } from 'viem'
import { relayer, UnknownOutcomeError, type TxResult } from '@Chain/Relayer'
import { canOpenRooms } from '@Chain/RelayerHealth'
import { jsonify, partActiveTypes, partDomain, trackActiveTypes, trackDomain, trackRentTypes } from '@Chain/TypedData'
import { fitOf, partProblem, type Fit, type PartProblem } from '@Engine/PartRules'
import { CatalogRepository } from '@Repositories/Catalog/CatalogRepository'
import { DuckRepository } from '@Repositories/Duck/DuckRepository'
import { PaymentRepository } from '@Repositories/Payment/PaymentRepository'
import { RoomRepository } from '@Repositories/Room/RoomRepository'
import type { MarketNames, NameProblem } from '@Services/Shop/MarketNames'
import { PublishPartDTO, ShopActionDTO, ShopCheckDTO, SignedShopActionDTO } from '@DTOs/ShopDTO'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { ConflictException } from '@Exceptions/ConflictException'
import { ForbiddenException } from '@Exceptions/ForbiddenException'
import { ShopActionKind } from '@Interfaces/IShop'
import { Payment } from '@Models/Payment'
import type { PartSlot } from '@Models/PartType'

export interface CatalogSync {
  syncPart: (typeId: number) => Promise<void>
  syncTrack: (trackId: number) => Promise<void>
}

export interface ShopPart {
  typeId: number
  name: string
  slot: PartSlot
  color: string
  drawing: string
  price: string
  isActive: boolean
  sold: number
  earned: string
}

export interface ShopCircuit {
  trackId: number
  name: string
  path: number[][]
  closed: boolean
  rent: string
  isActive: boolean
  rooms: number
  earned: string
}

const DAY_MS = 24 * 60 * 60_000
const MAX_PARTS_PER_DAY = 3
const MAX_CHANGES_PER_DAY = 20
const SIGNATURE_LIFETIME_S = 15 * 60
const MIN_RENT = 100_000n
const MAX_RENT = 100_000_000n
const PART_CREATOR_PERCENT = 85n
const CIRCUIT_OWNER_DIVISOR = 2n
const NOTHING_TO_CHANGE = 'It is already like that, nothing to change'
const SLOT_INDEX: Record<PartSlot, number> = { wings: 0, tail: 1, bill: 2 }
const PROBLEM_TEXT: Record<PartProblem, string> = {
  stats: 'Every plus must be paid with a minus',
  drawing: 'This drawing cannot be used, draw it again',
  price: 'The price must be 1 to 100 USDC',
  name: 'Pick another name: plain letters and numbers, and no real circuit, series or brand',
}

export class ShopService {
  private publishing = new Set<string>()
  private changing = new Set<string>()

  constructor(
    public paymentRepository: PaymentRepository,
    public catalogRepository: CatalogRepository,
    public duckRepository: DuckRepository,
    public roomRepository: RoomRepository,
    public catalogSync: CatalogSync,
    public marketNames: MarketNames,
  ) {}

  public async check(checkInput: ShopCheckDTO): Promise<{ nameProblem: NameProblem | null; fit: Record<string, Fit> }> {
    const tracks = (await this.catalogRepository.tracks()).filter((track) => track.status === 'active')

    return { nameProblem: checkInput.name ? await this.marketNames.problemOf(checkInput.name) : null, fit: Object.fromEntries(tracks.map((track) => [track.slug, fitOf(checkInput.stats, track)])) }
  }

  public async publish(part: PublishPartDTO): Promise<{ tx: string; url: string; typeId: number }> {
    if (this.publishing.has(part.creator)) throw new ConflictException('Your part is being published')

    this.publishing.add(part.creator)

    try {
      return await this.publishOnce(part)
    } finally {
      this.publishing.delete(part.creator)
    }
  }

  private async publishOnce(part: PublishPartDTO): Promise<{ tx: string; url: string; typeId: number }> {
    const problem = partProblem({ ...part.stats, name: part.name, drawing: part.drawing, price: part.price })

    if (problem) throw new BadRequestException(PROBLEM_TEXT[problem])

    await this.marketNames.assertFree(part.name)

    if (!canOpenRooms()) throw new BadRequestException('New parts are paused for a moment, try again later')

    if ((await this.paymentRepository.publishedSince(part.creator, 'create_part', DAY_MS)) >= MAX_PARTS_PER_DAY) throw new BadRequestException('You can make 3 parts a day. Come back tomorrow')

    const payment = await this.paymentRepository.create({ kind: 'create_part', payer: part.creator, amount: '0', nonce: this.newNonce().toString(), deadline: '0', status: 'pending', meta: { label: `Made · ${part.name}`, name: part.name } })
    await this.marketNames.claim(payment, part.name)
    let transaction: TxResult

    try {
      transaction = await relayer.createCreatorPart({ ...part, slot: SLOT_INDEX[part.slot] }, ({ hash, nonce }) => this.paymentRepository.markSigned(payment, hash, nonce))
    } catch (error) {
      return this.fail(payment, error)
    }

    return { tx: transaction.hash, url: transaction.url, ...(await this.completePublish(payment, transaction)) }
  }

  public async completePublish(payment: Payment, transaction: TxResult): Promise<{ typeId: number }> {
    const { typeId, tokenId } = relayer.partCreatedBy(transaction)
    await this.catalogSync.syncPart(typeId)

    if (!(await this.duckRepository.ownsPart(payment.payer, typeId))) await this.duckRepository.addLicense({ address: payment.payer, type_id: typeId, token_id: tokenId, tx_hash: transaction.hash })

    await this.paymentRepository.confirm(payment, transaction.hash)

    return { typeId }
  }

  private async fail(payment: Payment, error: unknown): Promise<never> {
    if (error instanceof UnknownOutcomeError) throw new ConflictException('Still being confirmed. It will show up in My shop')

    const message = (error as any)?.shortMessage || (error as Error).message
    await this.paymentRepository.fail(payment, message)
    console.error(`[shop] ${payment.kind} ${payment.id} of ${payment.payer} failed: ${message}`)

    throw new BadRequestException('It did not go through. Nothing was changed, try again')
  }

  private newNonce(): bigint {
    return BigInt('0x' + crypto.randomBytes(8).toString('hex'))
  }

  private async assertAllowed(action: ShopActionDTO): Promise<void> {
    await this.assertChange(action)

    if (!canOpenRooms()) throw new BadRequestException('Changes are paused for a moment, try again later')

    if ((await this.paymentRepository.publishedSince(action.owner, 'shop_update', DAY_MS)) >= MAX_CHANGES_PER_DAY) throw new BadRequestException('You can make 20 changes a day. Come back tomorrow')
  }

  private async assertChange(action: ShopActionDTO): Promise<void> {
    if (action.kind === 'part_active') {
      const part = await this.catalogRepository.partByTypeId(action.id)

      if (!part || part.platform || part.creator !== action.owner) throw new ForbiddenException('This part is not yours')

      if ((part.status === 'active') === action.active) throw new BadRequestException(NOTHING_TO_CHANGE)

      return
    }

    const track = await this.catalogRepository.trackByTokenId(action.id)

    if (!track || track.platform || track.holder !== action.owner) throw new ForbiddenException('This circuit is not yours')

    if (action.kind === 'track_rent' && (action.rent < MIN_RENT || action.rent > MAX_RENT)) throw new BadRequestException('The rent must be 0.10 to 100 USDC')

    const isSame = action.kind === 'track_rent' ? BigInt(track.rent_price) === action.rent : (track.status === 'active') === action.active

    if (isSame) throw new BadRequestException(NOTHING_TO_CHANGE)
  }

  private typedDataOf(action: ShopActionDTO, nonce: bigint, deadline: bigint) {
    const id = BigInt(action.id)

    if (action.kind === 'part_active') return { domain: partDomain(), types: partActiveTypes, primaryType: 'SetPartActive', message: { creator: action.owner, typeId: id, active: action.active, nonce, deadline } } as const

    if (action.kind === 'track_active') return { domain: trackDomain(), types: trackActiveTypes, primaryType: 'SetTrackActive', message: { holder: action.owner, trackId: id, active: action.active, nonce, deadline } } as const

    return { domain: trackDomain(), types: trackRentTypes, primaryType: 'SetTrackRent', message: { holder: action.owner, trackId: id, rent: action.rent, nonce, deadline } } as const
  }

  public async prepareAction(action: ShopActionDTO) {
    await this.assertAllowed(action)

    const nonce = this.newNonce()
    const deadline = BigInt(Math.floor(Date.now() / 1000) + SIGNATURE_LIFETIME_S)

    return jsonify({ nonce, deadline, typedData: this.typedDataOf(action, nonce, deadline) })
  }

  public async submitAction(action: SignedShopActionDTO): Promise<{ tx: string; url: string }> {
    if (this.changing.has(action.owner)) throw new ConflictException('Your last change is being saved')

    this.changing.add(action.owner)

    try {
      return await this.submitOnce(action)
    } finally {
      this.changing.delete(action.owner)
    }
  }

  private async submitOnce(action: SignedShopActionDTO): Promise<{ tx: string; url: string }> {
    await this.assertAllowed(action)

    const typedData = this.typedDataOf(action, action.nonce, action.deadline)
    const signatureMatches = await verifyTypedData({ address: action.owner, ...typedData, signature: action.signature } as Parameters<typeof verifyTypedData>[0]).catch(() => false)

    if (!signatureMatches) throw new BadRequestException('Signature does not match your wallet')

    const payment = await this.paymentRepository.create({ kind: 'shop_update', payer: action.owner, amount: '0', ref: String(action.id), nonce: action.nonce.toString(), deadline: action.deadline.toString(), status: 'pending', meta: { label: 'My shop', action: action.kind } })
    let transaction: TxResult

    try {
      transaction = await this.send(action, payment)
    } catch (error) {
      return this.fail(payment, error)
    }

    await this.completeAction(payment, transaction)

    return { tx: transaction.hash, url: transaction.url }
  }

  private send(action: SignedShopActionDTO, payment: Payment): Promise<TxResult> {
    const change = { signer: action.owner as Address, id: BigInt(action.id), nonce: action.nonce, deadline: action.deadline, signature: action.signature as Hex }
    const saveSigned = ({ hash, nonce }: { hash: Hex; nonce: number }) => this.paymentRepository.markSigned(payment, hash, nonce)

    if (action.kind === 'part_active') return relayer.setPartActive(change, action.active, saveSigned)

    if (action.kind === 'track_active') return relayer.setTrackActive(change, action.active, saveSigned)

    return relayer.setTrackRent(change, action.rent, saveSigned)
  }

  public async completeAction(payment: Payment, transaction: TxResult): Promise<void> {
    const kind = (payment.meta as { action: ShopActionKind }).action

    if (kind === 'part_active') await this.catalogSync.syncPart(Number(payment.ref))
    else await this.catalogSync.syncTrack(Number(payment.ref))

    await this.paymentRepository.confirm(payment, transaction.hash)
  }

  public async mine(owner: string): Promise<{ parts: ShopPart[]; circuits: ShopCircuit[] }> {
    const [parts, circuits] = await Promise.all([this.partsOf(owner), this.circuitsOf(owner)])

    return { parts, circuits }
  }

  private async partsOf(owner: string): Promise<ShopPart[]> {
    const parts = await this.catalogRepository.partsMadeBy(owner)

    return Promise.all(
      parts.map(async (part) => {
        const sold = await this.duckRepository.soldLicenses(part.type_id, owner)
        const earned = (BigInt(part.price) * PART_CREATOR_PERCENT * BigInt(sold)) / 100n

        return { typeId: part.type_id, name: part.name, slot: part.slot, color: '#' + part.color.toString(16).padStart(6, '0').toUpperCase(), drawing: part.drawing, price: String(part.price), isActive: part.status === 'active', sold, earned: earned.toString() }
      }),
    )
  }

  private async circuitsOf(owner: string): Promise<ShopCircuit[]> {
    const tracks = await this.catalogRepository.tracksHeldBy(owner)

    if (!tracks.length) return []

    const rooms = await this.roomRepository.codesOnTracks(tracks.map((track) => track.id))
    const paid = new Map((await this.paymentRepository.paidInRooms(rooms.map((room) => room.code))).map((row) => [row.room_code, BigInt(row.total)]))

    return tracks.map((track) => {
      const codes = rooms.filter((room) => room.track_id === track.id).map((room) => room.code)
      const earned = codes.reduce((sum, code) => sum + (paid.get(code) ?? 0n), 0n) / CIRCUIT_OWNER_DIVISOR

      return { trackId: track.token_id!, name: track.name, path: track.path, closed: track.closed, rent: String(track.rent_price), isActive: track.status === 'active', rooms: codes.length, earned: earned.toString() }
    })
  }
}
