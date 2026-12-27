import { isReservedName, nameKey } from '@Engine/CircuitRules'
import { CatalogRepository } from '@Repositories/Catalog/CatalogRepository'
import { PaymentRepository } from '@Repositories/Payment/PaymentRepository'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { Payment } from '@Models/Payment'

export type NameProblem = 'reserved' | 'taken'

const NAME_TAKEN = 'That name is already in the Market. Pick another one'

export class MarketNames {
  constructor(
    public paymentRepository: PaymentRepository,
    public catalogRepository: CatalogRepository,
  ) {}

  public async problemOf(name: string): Promise<NameProblem | null> {
    if (isReservedName(name)) return 'reserved'

    return (await this.isTaken(name)) ? 'taken' : null
  }

  public async assertFree(name: string): Promise<void> {
    if (await this.isTaken(name)) throw new BadRequestException(NAME_TAKEN)
  }

  public async claim(payment: Payment, name: string): Promise<void> {
    if (!(await this.isTaken(name, payment.id))) return

    await this.paymentRepository.fail(payment, NAME_TAKEN)

    throw new BadRequestException(NAME_TAKEN)
  }

  private async isTaken(name: string, beforePaymentId = Infinity): Promise<boolean> {
    const openPayments = await this.paymentRepository.openPublications()
    const [parts, tracks] = await Promise.all([this.catalogRepository.parts(), this.catalogRepository.tracks()])
    const earlierNames = openPayments.filter((payment) => payment.id < beforePaymentId).map((payment) => String(payment.meta?.name ?? ''))
    const wanted = nameKey(name)

    return [...earlierNames, ...parts.map((part) => part.name), ...tracks.map((track) => track.name)].some((usedName) => nameKey(usedName) === wanted)
  }
}
