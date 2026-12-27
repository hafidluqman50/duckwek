import crypto from 'crypto'
import { keccak256, toHex, type Address, type Hex } from 'viem'
import { env } from '@config/env'
import { joinBatcher } from '@Chain/JoinBatcher'
import { canOpenRooms } from '@Chain/RelayerHealth'
import { chainPrice } from '@Chain/Prices'
import { EMPTY_LOADOUT, NO_PART, NO_PERMIT, relayer, toPermitArg, UnknownOutcomeError, type LoadoutArg, type OnSigned, type OrderArg, type TxResult } from '@Chain/Relayer'
import { KIND, TEMPLATE_ID } from '@Chain/TypedData'
import { PaymentRepository } from '@Repositories/Payment/PaymentRepository'
import { RoomRepository } from '@Repositories/Room/RoomRepository'
import { CatalogRepository } from '@Repositories/Catalog/CatalogRepository'
import { DuckRepository } from '@Repositories/Duck/DuckRepository'
import { AuthNonceRepository } from '@Repositories/Auth/AuthNonceRepository'
import { PlayerRepository } from '@Repositories/Auth/PlayerRepository'
import { OrderCreateDTO } from '@DTOs/OrderCreateDTO'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { NotFoundException } from '@Exceptions/NotFoundException'
import { ConflictException } from '@Exceptions/ConflictException'
import { UnauthorizedException } from '@Exceptions/UnauthorizedException'
import { ShopService } from '@Services/Shop/ShopService'
import { CircuitService } from '@Services/Circuit/CircuitService'
import { roomEvents } from '@Services/Room/RoomEvents'
import { AuthNonce } from '@Models/AuthNonce'
import { Payment } from '@Models/Payment'
import { Room } from '@Models/Room'

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const ROOMS_PER_10_MIN = 5
const FAILURES_PER_10_MIN = 5
const TEN_MINUTES_MS = 10 * 60_000
const RECONCILE_IDLE_MS = 90_000
const BEING_CONFIRMED = 'Your payment is being confirmed. Do not pay again.'

interface OrderMeta {
  label: string
  sessionId: number
  template: 'balanced' | 'sprint' | 'tank'
  loadoutPartTypeId: number | null
  trackRowId?: number
  roomName?: string
  maxDucks?: number
  fillBots?: boolean
  transactionNonce?: number
}

const TEMPLATE_NAME: Record<number, 'balanced' | 'sprint' | 'tank'> = { 0: 'balanced', 1: 'sprint', 2: 'tank' }
const SLOT_INDEX: Record<string, number> = { wings: 0, tail: 1, bill: 2 }

export const roomKeyOf = (code: string): Hex => keccak256(toHex(code.toUpperCase()))

export class OrderService {
  private inflight = new Set<string>()

  constructor(
    public paymentRepository: PaymentRepository,
    public roomRepository: RoomRepository,
    public catalogRepository: CatalogRepository,
    public duckRepository: DuckRepository,
    public authNonceRepository: AuthNonceRepository,
    public playerRepository: PlayerRepository,
    public shopService: ShopService,
    public circuitService: CircuitService,
  ) {}

  private async newCode(): Promise<string> {
    for (let attempt = 0; attempt < 20; attempt++) {
      const code = 'WEK-' + Array.from(crypto.randomBytes(3)).map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('')

      if (!(await this.roomRepository.codeTaken(code))) return code
    }

    throw new ConflictException('Could not allocate a room code')
  }

  private async loadoutOf(address: string): Promise<{ arg: LoadoutArg; partTypeId: number | null }> {
    const duck = await this.duckRepository.byAddress(address)
    const template = TEMPLATE_ID[duck?.template || 'balanced'] ?? 0
    const partBySlot: [number, number, number] = [NO_PART, NO_PART, NO_PART]
    let partTypeId: number | null = null

    if (duck?.equipped_part_type_id !== null && duck?.equipped_part_type_id !== undefined) {
      const part = await this.catalogRepository.partByTypeId(duck.equipped_part_type_id)

      if (part && (await this.duckRepository.ownsPart(address, part.type_id))) {
        partBySlot[SLOT_INDEX[part.slot]] = part.type_id
        partTypeId = part.type_id
      }
    }

    return { arg: { template, partBySlot }, partTypeId }
  }

  private async session(payer: string, price: bigint): Promise<AuthNonce> {
    const session = await this.authNonceRepository.activeSession(payer)

    if (!session || !session.signature || session.deadline === null) throw new UnauthorizedException('Session ended, connect again')

    if (BigInt(session.spent) + price > BigInt(session.session_cap)) throw new UnauthorizedException('Session spending limit reached')

    return session
  }

  public async create(orderInput: OrderCreateDTO) {
    if (this.inflight.has(orderInput.payer)) throw new ConflictException('Payment already pending')

    this.inflight.add(orderInput.payer)

    try {
      if (await this.paymentRepository.hasOpenOrder(orderInput.payer)) throw new ConflictException(BEING_CONFIRMED)

      if ((await this.paymentRepository.recentFailed(orderInput.payer, TEN_MINUTES_MS)) >= FAILURES_PER_10_MIN) throw new BadRequestException('Too many failed payments, wait a few minutes')

      return await this.payOrder(orderInput)
    } finally {
      this.inflight.delete(orderInput.payer)
    }
  }

  private async payOrder(orderInput: OrderCreateDTO) {
    if (orderInput.kind === 'create_room') return this.createRoom(orderInput)

    if (orderInput.kind === 'join_room') return this.joinRoom(orderInput)

    return this.buyPart(orderInput)
  }

  private order(payer: string, kind: number, ref: bigint, roomKey: Hex, loadout: LoadoutArg, amount: bigint): OrderArg {
    return { payer: payer as Address, kind, ref, roomKey, loadout, amount, salt: BigInt('0x' + crypto.randomBytes(16).toString('hex')) }
  }

  private permitOf(session: AuthNonce) {
    return session.permit_used ? NO_PERMIT : toPermitArg(BigInt(session.session_cap), BigInt(session.deadline!), session.signature as Hex)
  }

  private async record(orderInput: OrderCreateDTO, order: OrderArg, session: AuthNonce, roomCode: string | null, meta: Omit<OrderMeta, 'sessionId' | 'template'>): Promise<Payment> {
    return this.paymentRepository.create({
      kind: orderInput.kind,
      payer: orderInput.payer,
      amount: order.amount.toString(),
      ref: order.ref.toString(),
      room_code: roomCode,
      nonce: order.salt.toString(),
      deadline: session.deadline!,
      status: 'pending',
      meta: { ...meta, sessionId: session.id, template: TEMPLATE_NAME[order.loadout.template] ?? 'balanced' },
    })
  }

  private saveSigned(payment: Payment): OnSigned {
    return ({ hash, nonce }) => this.paymentRepository.markSigned(payment, hash, nonce)
  }

  private metaOf(payment: Payment): OrderMeta {
    return payment.meta as unknown as OrderMeta
  }

  private async settle(payment: Payment, transaction: TxResult): Promise<void> {
    if (!(await this.paymentRepository.confirm(payment, transaction.hash))) return

    const session = await this.authNonceRepository.byId(this.metaOf(payment).sessionId)

    if (session) await this.authNonceRepository.recordSpend(session, BigInt(payment.amount))

    await this.playerRepository.markFirstSpend(payment.payer)
  }

  private async fail(payment: Payment, error: unknown): Promise<never> {
    if (error instanceof UnknownOutcomeError) throw new ConflictException(BEING_CONFIRMED)

    const message = (error as any)?.shortMessage || (error as Error).message
    await this.paymentRepository.fail(payment, message)

    throw new BadRequestException('Payment failed: ' + message)
  }

  private receiptOf(payment: Payment, transaction: TxResult) {
    return { tx: transaction.hash, url: transaction.url, kind: payment.kind, label: this.metaOf(payment).label, amount: String(payment.amount) }
  }

  private async createRoom(orderInput: OrderCreateDTO) {
    if (!canOpenRooms()) throw new BadRequestException('New rooms are paused for a moment, try again later')

    const track = await this.catalogRepository.trackByTokenId(orderInput.trackId!)

    if (!track || track.status !== 'active') throw new BadRequestException('That track is not available yet')

    const recent = await this.paymentRepository.recentPrepared(orderInput.payer, 'create_room', TEN_MINUTES_MS)

    if (recent >= ROOMS_PER_10_MIN) throw new BadRequestException('Too many rooms created, wait a few minutes')

    const price = await chainPrice(KIND.create_room, BigInt(track.token_id!))

    if (price > orderInput.shownPrice!) {
      await track.update({ rent_price: price.toString() })

      throw new ConflictException('The rent of this track changed. Check the new price and try again.')
    }

    const session = await this.session(orderInput.payer, price)
    const code = await this.newCode()
    const loadout = await this.loadoutOf(orderInput.payer)
    const order = this.order(orderInput.payer, KIND.create_room, BigInt(track.token_id!), roomKeyOf(code), loadout.arg, price)
    const payment = await this.record(orderInput, order, session, code, {
      label: `Room · ${track.name}`,
      loadoutPartTypeId: loadout.partTypeId,
      trackRowId: track.id,
      roomName: orderInput.roomName,
      maxDucks: orderInput.maxDucks,
      fillBots: orderInput.fillBots,
    })
    let transaction: TxResult

    try {
      transaction = await relayer.createRoom(order, this.permitOf(session), this.saveSigned(payment))
    } catch (error) {
      return this.fail(payment, error)
    }

    return this.completeRoom(payment, transaction)
  }

  private async completeRoom(payment: Payment, transaction: TxResult) {
    const code = payment.room_code!
    const meta = this.metaOf(payment)
    const room =
      (await this.roomRepository.byCode(code)) ??
      (await this.roomRepository.create({
        code,
        room_key: roomKeyOf(code),
        name: meta.roomName!,
        host: payment.payer,
        track_id: meta.trackRowId!,
        max_ducks: meta.maxDucks!,
        fill_bots: meta.fillBots!,
        status: 'lobby',
        chain_room_id: String(relayer.chainRoomIdOf(transaction)),
        create_tx: transaction.hash,
      }))
    await this.addPlayerFromProfile(room.id, payment.payer, transaction.hash, meta.template, meta.loadoutPartTypeId)
    await this.settle(payment, transaction)
    roomEvents.emit('room:changed', code)

    return { ...this.receiptOf(payment, transaction), roomCode: code }
  }

  private async joinRoom(orderInput: OrderCreateDTO) {
    const room = await this.roomRepository.byCode(orderInput.roomCode!)

    if (!room || room.status === 'pending') throw new NotFoundException('Room not found')

    if (room.status === 'closed') throw new BadRequestException('This room is closed')

    if (room.status !== 'lobby') throw new BadRequestException('This race already started')

    if (room.host === orderInput.payer || (await this.roomRepository.player(room.id, orderInput.payer))) return { alreadyIn: true, roomCode: room.code }

    if (!room.chain_room_id) throw new BadRequestException('This room has no on-chain id')

    const chainRoomId = Number(room.chain_room_id)
    const joining = joinBatcher.enter(chainRoomId)

    try {
      if ((await this.roomRepository.countPlayers(room.id)) + joining > room.max_ducks) throw new BadRequestException('Room is full')

      return await this.payTicket(orderInput, room, chainRoomId)
    } finally {
      joinBatcher.leave(chainRoomId)
    }
  }

  private async payTicket(orderInput: OrderCreateDTO, room: Room, chainRoomId: number) {
    const price = await chainPrice(KIND.join_room, 0n)

    if (price > orderInput.shownPrice!) throw new ConflictException('The ticket price changed. Check the new price and try again.')

    const session = await this.session(orderInput.payer, price)
    const loadout = await this.loadoutOf(orderInput.payer)
    const order = this.order(orderInput.payer, KIND.join_room, 0n, room.room_key as Hex, loadout.arg, price)
    const payment = await this.record(orderInput, order, session, room.code, { label: `Ticket · ${room.code}`, loadoutPartTypeId: loadout.partTypeId })
    const permit = this.permitOf(session)
    let transaction: TxResult

    try {
      const joinGas = await relayer.estimateJoinGas(order, permit)
      transaction = await joinBatcher.submit(chainRoomId, order, permit, joinGas, this.saveSigned(payment))
    } catch (error) {
      return this.fail(payment, error)
    }

    return this.completeTicket(payment, transaction)
  }

  private async completeTicket(payment: Payment, transaction: TxResult) {
    const room = await this.roomRepository.byCode(payment.room_code!)

    if (!room) throw new NotFoundException('Room not found')

    const meta = this.metaOf(payment)
    await this.addPlayerFromProfile(room.id, payment.payer, transaction.hash, meta.template, meta.loadoutPartTypeId)
    await this.settle(payment, transaction)
    roomEvents.emit('room:changed', room.code)

    return { ...this.receiptOf(payment, transaction), roomCode: room.code }
  }

  private async buyPart(orderInput: OrderCreateDTO) {
    const part = await this.catalogRepository.partByTypeId(orderInput.partTypeId!)

    if (!part || part.status !== 'active') throw new BadRequestException('That part is not for sale')

    if (await this.duckRepository.ownsPart(orderInput.payer, part.type_id)) throw new BadRequestException('You already own that part')

    const price = await chainPrice(KIND.buy_part, BigInt(part.type_id))
    const session = await this.session(orderInput.payer, price)
    const order = this.order(orderInput.payer, KIND.buy_part, BigInt(part.type_id), `0x${'0'.repeat(64)}`, EMPTY_LOADOUT, price)
    const payment = await this.record(orderInput, order, session, null, { label: `Part · ${part.name}`, loadoutPartTypeId: null })
    let transaction: TxResult

    try {
      transaction = await relayer.buyPart(order, this.permitOf(session), this.saveSigned(payment))
    } catch (error) {
      return this.fail(payment, error)
    }

    return this.completePart(payment, transaction)
  }

  private async completePart(payment: Payment, transaction: TxResult) {
    const partTypeId = Number(payment.ref)
    const tokenId = relayer.licenseTokenIdOf(transaction)

    if (!(await this.duckRepository.ownsPart(payment.payer, partTypeId))) await this.duckRepository.addLicense({ address: payment.payer, type_id: partTypeId, token_id: tokenId, tx_hash: transaction.hash })

    await this.settle(payment, transaction)

    return { ...this.receiptOf(payment, transaction), partTypeId, tokenId }
  }

  public async reconcilePayments(): Promise<void> {
    for (const payment of await this.paymentRepository.openPayments(RECONCILE_IDLE_MS)) {
      if (this.inflight.has(payment.payer)) continue

      try {
        await this.reconcile(payment)
      } catch (error) {
        console.error(`[payments] ${payment.id} room ${payment.room_code ?? '-'} still open:`, (error as any)?.shortMessage || (error as Error).message)
      }
    }
  }

  private async reconcile(payment: Payment): Promise<void> {
    if (!payment.tx_hash) return this.paymentRepository.fail(payment, 'No transaction was recorded')

    const { transactionNonce } = this.metaOf(payment)
    const isNonceSpent = transactionNonce !== undefined && (await relayer.isNonceSpent(transactionNonce))
    const found = await relayer.findTransaction(payment.tx_hash as Hex)

    if (!found) return isNonceSpent ? this.paymentRepository.fail(payment, 'Dropped by the network') : undefined

    if (!found.succeeded) return this.paymentRepository.fail(payment, `reverted ${payment.tx_hash}`)

    await this.completeOrder(payment, found.transaction)
    console.log(`[payments] ${payment.id} ${payment.kind} reconciled ${payment.tx_hash}`)
  }

  private async completeOrder(payment: Payment, transaction: TxResult): Promise<void> {
    if (payment.kind === 'create_room') return void (await this.completeRoom(payment, transaction))

    if (payment.kind === 'buy_part') return void (await this.completePart(payment, transaction))

    if (payment.kind === 'create_part') return void (await this.shopService.completePublish(payment, transaction))

    if (payment.kind === 'create_track') return void (await this.circuitService.completePublish(payment, transaction))

    if (payment.kind === 'shop_update') return void (await this.shopService.completeAction(payment, transaction))

    if (payment.kind !== 'join_room') return void (await this.paymentRepository.confirm(payment, transaction.hash))

    const { joined, failed } = relayer.joinResults(transaction)

    if (joined.has(payment.payer)) return void (await this.completeTicket(payment, transaction))

    await this.paymentRepository.fail(payment, failed.get(payment.payer) ?? 'Join was not recorded on-chain')
  }

  private async addPlayerFromProfile(roomId: number, address: string, joinTx: string | null, template: 'balanced' | 'sprint' | 'tank', partTypeId: number | null) {
    const duck = await this.duckRepository.byAddress(address)
    await this.roomRepository.addPlayer({
      room_id: roomId,
      address,
      duck_name: duck?.name || 'New duck',
      template,
      body_color: duck?.body_color || '#FFFFFF',
      bill_color: duck?.bill_color || '#FF9F1C',
      cosmetics: duck?.cosmetics || { hat: false, shades: false, scarf: false },
      part_type_id: partTypeId,
      join_tx: joinTx,
      joined_on_chain: true,
    })
  }
}
