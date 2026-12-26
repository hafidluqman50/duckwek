import { env } from '@config/env'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { publicClient } from './Contracts'
import { relayer, type OnSigned, type OrderArg, type PermitArg, type TxResult } from './Relayer'

interface Pending {
  order: OrderArg
  permit: PermitArg
  joinGas: bigint
  onSigned: OnSigned
  resolve: (result: TxResult) => void
  reject: (error: Error) => void
}

interface RoomQueue {
  queue: Pending[]
  timer: NodeJS.Timeout | null
  joining: number
  closed: boolean
}

export class JoinBatcher {
  private rooms = new Map<number, RoomQueue>()

  constructor(private windowMs = env.joinBatchWindowMs, private max = env.joinBatchMax) {}

  private room(id: number): RoomQueue {
    let roomQueue = this.rooms.get(id)

    if (!roomQueue) this.rooms.set(id, (roomQueue = { queue: [], timer: null, joining: 0, closed: false }))

    return roomQueue
  }

  enter(chainRoomId: number): number {
    const roomQueue = this.room(chainRoomId)

    if (roomQueue.closed) throw new BadRequestException('This race already started')

    return ++roomQueue.joining
  }

  leave(chainRoomId: number): void {
    this.room(chainRoomId).joining--
  }

  open(chainRoomId: number): void {
    this.room(chainRoomId).closed = false
  }

  async submit(chainRoomId: number, order: OrderArg, permit: PermitArg, joinGas: bigint, onSigned: OnSigned): Promise<TxResult> {
    const hasCode = !!(await publicClient.getCode({ address: order.payer }))

    return new Promise((resolve, reject) => {
      const pending = { order, permit, joinGas, onSigned, resolve, reject }

      if (hasCode) return void this.send(chainRoomId, [pending])

      const roomQueue = this.room(chainRoomId)
      roomQueue.queue.push(pending)

      if (roomQueue.queue.length >= this.max) void this.flush(chainRoomId)
      else if (!roomQueue.timer) roomQueue.timer = setTimeout(() => void this.flush(chainRoomId), this.windowMs)
    })
  }

  async flush(chainRoomId: number): Promise<void> {
    const roomQueue = this.room(chainRoomId)

    if (roomQueue.timer) clearTimeout(roomQueue.timer)

    roomQueue.timer = null
    const batch = roomQueue.queue.splice(0, this.max)

    if (!batch.length) return

    await this.send(chainRoomId, batch)

    if (roomQueue.queue.length) void this.flush(chainRoomId)
  }

  private async send(chainRoomId: number, batch: Pending[]): Promise<void> {
    const joinGas = batch.reduce((highest, pending) => (pending.joinGas > highest ? pending.joinGas : highest), 0n)

    try {
      const transaction = await relayer.joinBatch(
        chainRoomId,
        batch.map((pending) => pending.order),
        batch.map((pending) => pending.permit),
        joinGas,
        async (signed) => void (await Promise.all(batch.map((pending) => pending.onSigned(signed)))),
      )
      const { joined, failed } = relayer.joinResults(transaction)

      for (const pending of batch) {
        const payer = pending.order.payer.toLowerCase()

        if (joined.has(payer)) pending.resolve(transaction)
        else pending.reject(new Error(failed.get(payer) || 'Join was not recorded on-chain'))
      }
    } catch (error) {
      for (const pending of batch) pending.reject(error as Error)
    }
  }

  async closeAndDrain(chainRoomId: number, timeoutMs = 40_000): Promise<void> {
    const startedAt = Date.now()
    const roomQueue = this.room(chainRoomId)
    roomQueue.closed = true

    while (roomQueue.joining && Date.now() - startedAt < timeoutMs) await new Promise((resolve) => setTimeout(resolve, 50))

    if (!roomQueue.joining) return

    roomQueue.closed = false

    throw new BadRequestException('Some tickets are still being confirmed, start again in a moment')
  }
}

export const joinBatcher = new JoinBatcher()
