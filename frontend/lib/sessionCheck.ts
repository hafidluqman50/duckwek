import type { SessionTypedData } from '@/http/auth/authApi'
import type { WithdrawalTypedData } from '@/http/profile/profileApi'

export interface ExpectedPermit {
  owner: string
  spender: string
  token: string
  chainId: number
  value: bigint
  maxDeadline: number
}

export interface ExpectedWithdrawal {
  owner: string
  amount: bigint
  vault: string
  chainId: number
}

const MISMATCH = 'This sign-in request does not match what the page shows. Nothing was signed.'
const WITHDRAWAL_MISMATCH = 'This withdrawal does not match what the page shows. Nothing was signed.'

const isAddress = (value: string) => /^0x[0-9a-fA-F]{40}$/.test(value)
const isSameAddress = (left: string, right: string) => isAddress(right) && left.toLowerCase() === right.toLowerCase()

export function assertSessionPermit(typedData: SessionTypedData, expected: ExpectedPermit): void {
  const { domain, message, primaryType } = typedData
  const isForThisApp = primaryType === 'Permit' && Number(domain.chainId) === expected.chainId && isSameAddress(domain.verifyingContract, expected.token) && isSameAddress(message.spender, expected.spender)
  const isWhatThePlayerChose = isSameAddress(message.owner, expected.owner) && BigInt(message.value) === expected.value && Number(message.deadline) <= expected.maxDeadline

  if (!isForThisApp || !isWhatThePlayerChose) throw new Error(MISMATCH)
}

export function assertWithdrawal(typedData: WithdrawalTypedData, expected: ExpectedWithdrawal): void {
  const { domain, message, primaryType } = typedData
  const isForThisApp = primaryType === 'Withdrawal' && Number(domain.chainId) === expected.chainId && isSameAddress(domain.verifyingContract, expected.vault)
  const isToThePlayer = isSameAddress(message.owner, expected.owner) && isSameAddress(message.to, expected.owner) && BigInt(message.amount) === expected.amount

  if (!isForThisApp || !isToThePlayer) throw new Error(WITHDRAWAL_MISMATCH)
}
