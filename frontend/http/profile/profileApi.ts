import { api } from '@/http/client'
import type { Duck, Me } from '@/lib/types'

export interface WithdrawalMessage { owner: `0x${string}`; to: `0x${string}`; amount: string; nonce: string; deadline: string }
export interface WithdrawalTypedData {
  domain: { name: string; version: string; chainId: number; verifyingContract: `0x${string}` }
  types: Record<string, { name: string; type: string }[]>
  primaryType: string
  message: WithdrawalMessage
}

export const fetchMe = () => api<Me>('/api/me')
export const saveDuck = (duck: Pick<Duck, 'name' | 'template' | 'bodyColor' | 'billColor' | 'cosmetics' | 'equippedPartTypeId'>) => api<Duck>('/api/me/duck', { method: 'PUT', body: duck })
export const prepareWithdraw = () => api<{ withdrawal: WithdrawalMessage; typedData: WithdrawalTypedData }>('/api/withdraw/prepare', { method: 'POST', body: {} })
export const submitWithdraw = (withdrawal: unknown, signature: string) => api<{ tx: string; url: string | null }>('/api/withdraw/submit', { method: 'POST', body: { withdrawal, signature } })
