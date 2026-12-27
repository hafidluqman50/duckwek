import { api } from '@/http/client'
import type { PreparedSignature } from '@/http/shop/shopApi'

export type CircuitProblem = 'open' | 'size' | 'touch' | 'sharp' | 'laps' | 'real_circuit'
export interface CircuitForm { segments: `0x${string}`; laps: number; name: string; rent: string; promise: true }

export const checkCircuitShape = (segments: string) => api<{ problem: CircuitProblem | null }>('/api/circuits/check', { method: 'POST', body: { segments, laps: 1 } })
export const prepareCircuit = (circuit: CircuitForm) => api<PreparedSignature>('/api/circuits/prepare', { method: 'POST', body: circuit })
export const submitCircuit = (circuit: CircuitForm, { nonce, deadline }: PreparedSignature, signature: string) => api<{ tx: string; url: string; trackId: number }>('/api/circuits/submit', { method: 'POST', body: { ...circuit, nonce, deadline, signature } })
