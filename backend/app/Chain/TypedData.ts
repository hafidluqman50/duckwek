import { env } from '@config/env'
import { addresses } from './Contracts'

export const TEMPLATE_ID: Record<string, number> = { balanced: 0, sprint: 1, tank: 2 }
export const KIND = { create_room: 1, join_room: 2, buy_part: 3 } as const

export const permitTypes = {
  Permit: [
    { name: 'owner', type: 'address' },
    { name: 'spender', type: 'address' },
    { name: 'value', type: 'uint256' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
} as const

export const usdcDomain = () => ({ name: env.usdcName, version: env.usdcVersion, chainId: env.chainId, verifyingContract: addresses.usdc })

export const withdrawalTypes = {
  Withdrawal: [
    { name: 'owner', type: 'address' },
    { name: 'to', type: 'address' },
    { name: 'amount', type: 'uint256' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
} as const

export const partActiveTypes = {
  SetPartActive: [
    { name: 'creator', type: 'address' },
    { name: 'typeId', type: 'uint256' },
    { name: 'active', type: 'bool' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
} as const

export const trackActiveTypes = {
  SetTrackActive: [
    { name: 'holder', type: 'address' },
    { name: 'trackId', type: 'uint256' },
    { name: 'active', type: 'bool' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
} as const

export const trackRentTypes = {
  SetTrackRent: [
    { name: 'holder', type: 'address' },
    { name: 'trackId', type: 'uint256' },
    { name: 'rent', type: 'uint96' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
} as const

export const createTrackTypes = {
  CreateTrack: [
    { name: 'creator', type: 'address' },
    { name: 'nameHash', type: 'bytes32' },
    { name: 'segmentsHash', type: 'bytes32' },
    { name: 'laps', type: 'uint16' },
    { name: 'rent', type: 'uint96' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
} as const

export const partDomain = () => ({ name: 'DuckWekPart', version: '1', chainId: env.chainId, verifyingContract: addresses.parts })
export const trackDomain = () => ({ name: 'DuckWekTrack', version: '1', chainId: env.chainId, verifyingContract: addresses.tracks })
export const vaultDomain = () => ({ name: 'DuckWekVault', version: '1', chainId: env.chainId, verifyingContract: addresses.vault })

export const jsonify = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value, (_key, entry) => (typeof entry === 'bigint' ? entry.toString() : entry)))
