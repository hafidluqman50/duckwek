import { keccak256, stringToHex } from 'viem'
import type { SessionTypedData } from '@/http/auth/authApi'
import type { WithdrawalTypedData } from '@/http/profile/profileApi'
import type { ShopAction } from '@/http/shop/shopApi'
import type { CircuitForm } from '@/http/circuits/circuitsApi'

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

export interface SignedTypedData {
  domain: { name: string; version: string; chainId: number; verifyingContract: `0x${string}` }
  types: Record<string, { name: string; type: string }[]>
  primaryType: string
  message: Record<string, string | number | boolean>
}

const CHANGE_MISMATCH = 'This request does not match what the page shows. Nothing was signed.'

export function assertShopAction(typedData: SignedTypedData, expected: { owner: string; action: ShopAction; partContract: string; trackContract: string; chainId: number }): void {
  const { domain, message, primaryType } = typedData
  const { action, owner } = expected
  const isPart = action.kind === 'part_active'
  const expectedType = { part_active: 'SetPartActive', track_active: 'SetTrackActive', track_rent: 'SetTrackRent' }[action.kind]
  const isForThisApp = primaryType === expectedType && Number(domain.chainId) === expected.chainId && isSameAddress(domain.verifyingContract, isPart ? expected.partContract : expected.trackContract)
  const isTheirItem = isSameAddress(String(isPart ? message.creator : message.holder), owner) && String(isPart ? message.typeId : message.trackId) === String(action.id)
  const isTheirChoice = action.kind === 'track_rent' ? String(message.rent) === action.rent : message.active === action.active

  if (!isForThisApp || !isTheirItem || !isTheirChoice) throw new Error(CHANGE_MISMATCH)
}

export function assertCircuit(typedData: SignedTypedData, expected: { owner: string; circuit: CircuitForm; trackContract: string; chainId: number }): void {
  const { domain, message, primaryType } = typedData
  const { circuit } = expected
  const isForThisApp = primaryType === 'CreateTrack' && Number(domain.chainId) === expected.chainId && isSameAddress(domain.verifyingContract, expected.trackContract)
  const isTheirCircuit = isSameAddress(String(message.creator), expected.owner) && message.nameHash === keccak256(stringToHex(circuit.name)) && message.segmentsHash === keccak256(circuit.segments)
  const isTheirChoice = Number(message.laps) === circuit.laps && String(message.rent) === circuit.rent

  if (!isForThisApp || !isTheirCircuit || !isTheirChoice) throw new Error(CHANGE_MISMATCH)
}
