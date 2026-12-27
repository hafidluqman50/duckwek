import { api } from '@/http/client'
import type { PartSlot } from '@/lib/partDrawing'
import type { SignedTypedData } from '@/lib/sessionCheck'

export interface PartPower { speed: number; weight: number; boost: number }
export interface PartForm extends PartPower { name: string; slot: PartSlot; color: string; drawing: string; price: string }
export type ShopAction = { kind: 'part_active' | 'track_active'; id: number; active: boolean } | { kind: 'track_rent'; id: number; rent: string }
export interface PreparedSignature { nonce: string; deadline: string; typedData: SignedTypedData }
export interface ShopPart { typeId: number; name: string; slot: PartSlot; color: string; drawing: string; price: string; isActive: boolean; sold: number; earned: string }
export interface ShopCircuit { trackId: number; name: string; path: number[][]; closed: boolean; rent: string; isActive: boolean; rooms: number; earned: string }
export interface Shop { parts: ShopPart[]; circuits: ShopCircuit[] }
export type NameProblem = 'reserved' | 'taken'
export interface PartCheck { nameProblem: NameProblem | null; fit: Record<string, number> }

export const fetchShop = () => api<Shop>('/api/shop/mine')
export const checkPart = (power: PartPower, name: string) => api<PartCheck>('/api/shop/check', { method: 'POST', body: { ...power, name } })
export const publishPart = (part: PartForm) => api<{ tx: string; url: string; typeId: number }>('/api/shop/parts', { method: 'POST', body: part })
export const prepareShopAction = (action: ShopAction) => api<PreparedSignature>('/api/shop/actions/prepare', { method: 'POST', body: action })
export const submitShopAction = (action: ShopAction, { nonce, deadline }: PreparedSignature, signature: string) => api<{ tx: string; url: string }>('/api/shop/actions/submit', { method: 'POST', body: { ...action, nonce, deadline, signature } })
