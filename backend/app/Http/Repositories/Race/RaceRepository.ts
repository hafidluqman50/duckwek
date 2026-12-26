import { Race, RankRow } from '@Models/Race'
import { RaceTick } from '@Models/RaceTick'

export class RaceRepository {
  public async nextRaceId(roomId: number): Promise<number> {
    return (await Race.count({ where: { room_id: roomId } })) + 1
  }

  public async create(attributes: { room_id: number; race_id: string; seed: string; start_block: string; start_tx?: string | null; engine_version?: string | null; participants_root?: string | null; layout_version?: number | null }): Promise<Race> {
    return Race.create(attributes as any)
  }

  public async finish(race: Race, attributes: { end_block: string; ranking: RankRow[]; podium: string[]; results_root: string; cheers: Record<string, Record<string, number>>; cheers_root: string; status: Race['status'] }): Promise<Race> {
    return race.update(attributes)
  }

  public async latest(roomId: number): Promise<Race | null> {
    return Race.findOne({ where: { room_id: roomId }, order: [['id', 'DESC']] })
  }

  public async settling(): Promise<Race[]> {
    return Race.findAll({ where: { status: 'settling' }, order: [['id', 'ASC']] })
  }

  public async settle(race: Race, transactionHash: string): Promise<boolean> {
    const [settledCount] = await Race.update({ status: 'settled', settle_tx: transactionHash }, { where: { id: race.id, status: 'settling' } })

    return settledCount > 0
  }

  public async addTick(row: { room_id: number; race_id: string; seq: number; step: number; blk: string; positions: string; tx_hash: string | null; included_block: string | null; status: string; gas_limit: number; submit_to_receipt_ms: number }): Promise<RaceTick> {
    return RaceTick.create(row as any)
  }
}
