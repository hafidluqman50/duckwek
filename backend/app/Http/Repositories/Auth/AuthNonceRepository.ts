import { Op } from 'sequelize'
import { AuthNonce } from '@Models/AuthNonce'

export class AuthNonceRepository {
  public async create(address: string, nonce: string, ttlMs: number, permit: { permit_nonce: string; deadline: string; session_cap: string }): Promise<AuthNonce> {
    return AuthNonce.create({ address, nonce, expires_at: new Date(Date.now() + ttlMs), ...permit } as any)
  }

  public async byRequest(address: string, nonce: string): Promise<AuthNonce | null> {
    return AuthNonce.findOne({ where: { address, nonce, used: false, expires_at: { [Op.gt]: new Date() } } })
  }

  public async byId(id: number): Promise<AuthNonce | null> {
    return AuthNonce.findByPk(id)
  }

  public async alreadySignedIn(authNonce: AuthNonce): Promise<boolean> {
    return (await AuthNonce.count({ where: { address: authNonce.address, used: true, permit_nonce: authNonce.permit_nonce, deadline: authNonce.deadline, session_cap: authNonce.session_cap } })) > 0
  }

  public async startSession(authNonce: AuthNonce, signature: string): Promise<void> {
    await authNonce.update({ used: true, signature })
  }

  public async endSession(address: string, id: number): Promise<void> {
    await AuthNonce.update({ signature: null }, { where: { address, id } })
  }

  public async activeSession(address: string): Promise<AuthNonce | null> {
    return AuthNonce.findOne({ where: { address, used: true, signature: { [Op.ne]: null }, deadline: { [Op.gt]: String(Math.floor(Date.now() / 1000)) } }, order: [['id', 'DESC']] })
  }

  public async recordSpend(authNonce: AuthNonce, amount: bigint): Promise<void> {
    await authNonce.update({ spent: String(BigInt(authNonce.spent) + amount), permit_used: true })
  }
}
