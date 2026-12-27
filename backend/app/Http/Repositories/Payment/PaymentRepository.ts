import { col, fn, Op } from 'sequelize'
import { Payment } from '@Models/Payment'

const ORDER_KINDS: Payment['kind'][] = ['create_room', 'join_room', 'buy_part']
const SHOP_KINDS: Payment['kind'][] = ['create_part', 'create_track', 'shop_update']

export class PaymentRepository {
  public async create(attributes: Partial<Payment> & { kind: Payment['kind']; payer: string; amount: string; nonce: string; deadline: string }): Promise<Payment> {
    return Payment.create(attributes as any)
  }

  public async markSigned(payment: Payment, transactionHash: string, transactionNonce: number): Promise<void> {
    await payment.update({ tx_hash: transactionHash, meta: { ...payment.meta, transactionNonce } })
  }

  public async confirm(payment: Payment, transactionHash: string): Promise<boolean> {
    const [confirmedCount] = await Payment.update({ status: 'confirmed', tx_hash: transactionHash }, { where: { id: payment.id, status: 'pending' } })

    return confirmedCount > 0
  }

  public async fail(payment: Payment, reason: string): Promise<void> {
    await Payment.update({ status: 'failed', error: reason }, { where: { id: payment.id, status: 'pending' } })
  }

  public async openPayments(idleMs: number): Promise<Payment[]> {
    return Payment.findAll({ where: { status: 'pending', updated_at: { [Op.lt]: new Date(Date.now() - idleMs) } }, order: [['id', 'ASC']], limit: 100 })
  }

  public async hasOpenOrder(payer: string): Promise<boolean> {
    return (await Payment.count({ where: { payer, status: 'pending', kind: ORDER_KINDS } })) > 0
  }

  public async hasOpenTicket(roomCode: string): Promise<boolean> {
    return (await Payment.count({ where: { room_code: roomCode, status: 'pending', kind: 'join_room' } })) > 0
  }

  public async recentFailed(payer: string, windowMs: number): Promise<number> {
    return Payment.count({ where: { payer, status: 'failed', kind: ORDER_KINDS, created_at: { [Op.gte]: new Date(Date.now() - windowMs) } } })
  }

  public async byId(id: number): Promise<Payment | null> {
    return Payment.findByPk(id)
  }

  public async activity(payer: string): Promise<Payment[]> {
    return Payment.findAll({ where: { payer, kind: { [Op.notIn]: SHOP_KINDS } }, order: [['id', 'DESC']], limit: 30 })
  }

  public async recentPrepared(payer: string, kind: Payment['kind'], windowMs: number): Promise<number> {
    return Payment.count({ where: { payer, kind, created_at: { [Op.gte]: new Date(Date.now() - windowMs) } } })
  }

  public async publishedSince(payer: string, kind: Payment['kind'], windowMs: number): Promise<number> {
    return Payment.count({ where: { payer, kind, status: ['pending', 'confirmed'], created_at: { [Op.gte]: new Date(Date.now() - windowMs) } } })
  }

  public async openPublications(): Promise<Payment[]> {
    return Payment.findAll({ where: { kind: ['create_part', 'create_track'], status: 'pending' } })
  }

  public async paidInRooms(roomCodes: string[]): Promise<{ room_code: string; total: string }[]> {
    return Payment.findAll({ attributes: ['room_code', [fn('SUM', col('amount')), 'total']], where: { room_code: roomCodes, kind: ['create_room', 'join_room'], status: 'confirmed' }, group: ['room_code'], raw: true }) as unknown as Promise<{ room_code: string; total: string }[]>
  }

  public async confirmedFaucet(payer: string): Promise<Payment | null> {
    return Payment.findOne({ where: { payer, kind: 'faucet', status: 'confirmed' }, order: [['id', 'DESC']] })
  }
}
