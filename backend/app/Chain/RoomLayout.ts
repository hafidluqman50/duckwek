import type { Address, Hex } from 'viem'
import { bytesOf, profileOf } from '@Engine/Segments'
import type { TrackProfile } from '@Models/Track'
import { addresses, publicClient } from './Contracts'
import { trackNftAbi, vaultAbi } from './abis'

export interface RoomLayout {
  version: number
  segments: Hex
  laps: number
  profile: TrackProfile
}

export async function readRoomLayout(roomKey: Hex): Promise<RoomLayout> {
  const [, trackId, , , version] = (await publicClient.readContract({ address: addresses.vault, abi: vaultAbi, functionName: 'rooms', args: [roomKey] })) as unknown as [Address, bigint, bigint, number, number]
  const [segments, laps] = (await publicClient.readContract({ address: addresses.tracks, abi: trackNftAbi, functionName: 'layoutOf', args: [trackId, version] })) as unknown as [Hex, number]

  return { version, segments, laps: Number(laps), profile: profileOf(bytesOf(segments)) }
}
