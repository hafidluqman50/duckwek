import { encodeAbiParameters, keccak256, type Address, type Hex } from 'viem'
import { env } from '@config/env'
import { Track } from '@Models/Track'
import { PartType, type PartSlot } from '@Models/PartType'
import { bytesOf, layoutPath, profileOf, sectorsOf, turnsAndLength } from '@Engine/Segments'
import { addresses, publicClient } from './Contracts'
import { partNftAbi, trackNftAbi } from './abis'

const SLOTS: PartSlot[] = ['wings', 'tail', 'bill']
const keyName = (statKey: Hex): string => Buffer.from(statKey.slice(2), 'hex').toString('utf8').replace(/\0+$/, '')
const slugOf = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export async function syncCatalog(): Promise<{ parts: number; tracks: number }> {
  const parts = await syncParts()
  const tracks = await syncTracks()

  return { parts, tracks }
}

const readPart = <T>(functionName: string, args: unknown[] = []) =>
  publicClient.readContract({ address: addresses.parts as Address, abi: partNftAbi, functionName, args } as any) as Promise<T>

const readTrack = <T>(functionName: string, args: unknown[] = []) =>
  publicClient.readContract({ address: addresses.tracks as Address, abi: trackNftAbi, functionName, args } as any) as Promise<T>

async function syncParts(): Promise<number> {
  const count = Number(await readPart<bigint>('typeCount'))
  const keys = await statKeys()

  for (let typeId = 0; typeId < count; typeId++) await syncPart(typeId, keys)

  return count
}

async function statKeys(): Promise<Hex[]> {
  const statCount = Number(await readPart<bigint>('statCount'))
  const keys: Hex[] = []

  for (let keyIndex = 0; keyIndex < statCount; keyIndex++) keys.push(await readPart<Hex>('statKeys', [BigInt(keyIndex)]))

  return keys
}

export async function syncPart(typeId: number, knownKeys?: Hex[]): Promise<void> {
  const keys = knownKeys ?? (await statKeys())
  const part = await readPart<{ name: string; creator: Address; price: bigint; slot: number; color: number; platform: boolean; active: boolean }>('partType', [BigInt(typeId)])
  const drawing = await readPart<Hex>('drawingOf', [BigInt(typeId)])
  const stats: Record<string, number> = {}

  for (const key of keys) stats[keyName(key)] = Number(await readPart<number>('statOf', [BigInt(typeId), key]))

  const row = {
    type_id: typeId,
    name: part.name,
    slot: SLOTS[part.slot] ?? 'wings',
    speed: stats.speed ?? 0,
    weight: stats.weight ?? 0,
    boost: stats.boost ?? 0,
    color: Number(part.color),
    drawing: drawing === '0x' ? '' : drawing,
    stats,
    price: part.price.toString(),
    creator: part.creator.toLowerCase(),
    platform: part.platform,
    status: (part.active ? 'active' : 'discontinued') as 'active' | 'discontinued',
  }
  const existing = await PartType.findOne({ where: { type_id: typeId } })

  if (existing) await existing.update({ ...row, fit: {} })
  else await PartType.create({ ...row, fit: {} } as any)
}

async function syncTracks(): Promise<number> {
  const next = Number(await readTrack<bigint>('nextId'))

  for (let trackId = 1; trackId < next; trackId++) await syncTrack(trackId)

  return next - 1
}

export async function syncTrack(trackId: number): Promise<void> {
  const track = await readTrack<{ name: string; creator: Address; rent: bigint; platform: boolean; active: boolean; version: number; editsUsed: number }>('track', [BigInt(trackId)])
  const [segments, laps] = await readTrack<[Hex, number]>('layoutOf', [BigInt(trackId), track.version])
  const holder = (await readTrack<Address>('ownerOf', [BigInt(trackId)])).toLowerCase()
  const rent = await readTrack<bigint>('rentOf', [BigInt(trackId)])
  const segmentBytes = bytesOf(segments)
  const { turns, lengthM } = turnsAndLength(segmentBytes)
  const { path, closed } = layoutPath(segmentBytes)
  const row = {
    token_id: trackId,
    name: track.name,
    description: `${turns} turns · ${lengthM} m · ${laps} ${laps === 1 ? 'lap' : 'laps'}`,
    creator: track.creator.toLowerCase(),
    platform: track.platform,
    rent_price: rent.toString(),
    laps: Number(laps),
    turns,
    length_m: lengthM,
    closed,
    path,
    sectors: sectorsOf(path.length),
    profile: profileOf(segmentBytes),
    segments,
    layout_version: Number(track.version),
    layout_hash: keccak256(encodeAbiParameters([{ type: 'bytes' }, { type: 'uint16' }], [segments, laps])),
    holder,
    status: (track.active ? 'active' : 'coming_soon') as 'active' | 'coming_soon',
  }
  const existing = await Track.findOne({ where: { token_id: trackId } })

  if (existing) await existing.update({ ...row, slug: existing.slug === slugOf(track.name) ? existing.slug : await freeSlug(slugOf(track.name), existing.id) })
  else await Track.create({ ...row, slug: await freeSlug(slugOf(track.name), null) } as any)
}

async function freeSlug(base: string, selfId: number | null): Promise<string> {
  let slug = base

  for (let suffix = 2; ; suffix++) {
    const clash = await Track.findOne({ where: { slug } })

    if (!clash || clash.id === selfId) return slug

    slug = `${base}-${suffix}`
  }
}

let timer: NodeJS.Timeout | null = null

export async function startCatalogSync(everyMs = 5 * 60_000): Promise<void> {
  const run = async () => {
    try {
      const synced = await syncCatalog()
      console.log(`[catalog] synced from chain: ${synced.parts} parts, ${synced.tracks} tracks (parts ${env.contracts.parts}, tracks ${env.contracts.tracks})`)
    } catch (error) {
      console.error('[catalog] sync failed, serving the last copy:', (error as any)?.shortMessage || (error as Error).message)
    }
  }
  await run()

  timer = setInterval(run, everyMs)
  timer.unref()
}
