import crypto from 'crypto'
import { verifyTypedData, type Address } from 'viem'
import { addresses, publicClient } from '@Chain/Contracts'
import { vaultAbi } from '@Chain/abis'
import { relayer, UnknownOutcomeError } from '@Chain/Relayer'
import { jsonify, vaultDomain, withdrawalTypes } from '@Chain/TypedData'
import { PaymentRepository } from '@Repositories/Payment/PaymentRepository'
import { WithdrawPrepareDTO, WithdrawSubmitDTO } from '@DTOs/WithdrawDTO'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { ConflictException } from '@Exceptions/ConflictException'
import { ForbiddenException } from '@Exceptions/ForbiddenException'

const TTL_S = 15 * 60
const MIN_GASLESS_WITHDRAWAL = 10_000n

export class WithdrawService {
  constructor(public paymentRepository: PaymentRepository) {}

  public async prepare(prepareInput: WithdrawPrepareDTO) {
    const available = (await publicClient.readContract({ address: addresses.vault, abi: vaultAbi, functionName: 'available', args: [prepareInput.owner as Address] })) as bigint
    const amount = prepareInput.amount ?? available

    if (amount <= 0n) throw new BadRequestException('Nothing to withdraw yet')

    if (amount < MIN_GASLESS_WITHDRAWAL) throw new BadRequestException('The minimum withdrawal is 0.01 USDC')

    if (amount > available) throw new BadRequestException('That is more than you have earned')

    const withdrawal = { owner: prepareInput.owner, to: prepareInput.to, amount, nonce: BigInt('0x' + crypto.randomBytes(8).toString('hex')), deadline: BigInt(Math.floor(Date.now() / 1000) + TTL_S) }

    return jsonify({ withdrawal, typedData: { domain: vaultDomain(), types: withdrawalTypes, primaryType: 'Withdrawal', message: withdrawal } })
  }

  public async submit(submitInput: WithdrawSubmitDTO) {
    const withdrawal = submitInput.withdrawal

    if (withdrawal.owner.toLowerCase() !== submitInput.owner) throw new ForbiddenException('Not your withdrawal')

    if (withdrawal.amount < MIN_GASLESS_WITHDRAWAL) throw new BadRequestException('The minimum withdrawal is 0.01 USDC')

    const signatureMatches = await verifyTypedData({ address: withdrawal.owner, domain: vaultDomain(), types: withdrawalTypes, primaryType: 'Withdrawal', message: withdrawal, signature: submitInput.signature }).catch(() => false)

    if (!signatureMatches) throw new BadRequestException('Signature does not match your wallet')

    const payment = await this.paymentRepository.create({ kind: 'withdraw', payer: submitInput.owner, amount: withdrawal.amount.toString(), nonce: withdrawal.nonce.toString(), deadline: withdrawal.deadline.toString(), status: 'pending', meta: { label: 'Withdraw earnings', to: withdrawal.to } })

    try {
      const transaction = await relayer.withdraw(withdrawal, submitInput.signature, ({ hash, nonce }) => this.paymentRepository.markSigned(payment, hash, nonce))
      await this.paymentRepository.confirm(payment, transaction.hash)

      return { tx: transaction.hash, url: transaction.url }
    } catch (error) {
      if (error instanceof UnknownOutcomeError) throw new ConflictException('Your withdrawal is being confirmed. Do not send it again.')

      const message = (error as any)?.shortMessage || (error as Error).message
      await this.paymentRepository.fail(payment, message)

      throw new BadRequestException('Withdraw failed: ' + message)
    }
  }
}
