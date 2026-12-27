type Row = Record<string, any>

const QUERY_DELAY_MS = 5

const query = async <Result>(read: () => Result): Promise<Result> => {
  await new Promise((resolve) => setTimeout(resolve, QUERY_DELAY_MS))

  return read()
}

const toRow = (attributes: Row): Row => {
  const row: Row = { ...attributes }
  row.update = (changes: Row) => query(() => Object.assign(row, changes))

  return row
}

const TRACK = { id: 1, token_id: 1, name: 'Kali', status: 'active', rent_price: '1000000' }

export function createRepositories() {
  const nonces: Row[] = []
  const payments: Row[] = []
  const rooms: Row[] = []
  const players: Row[] = []
  const races: Row[] = []
  const licenses: Row[] = []
  const parts: Row[] = []
  const tracks: Row[] = []
  const track = toRow(TRACK)

  const insert = (table: Row[], attributes: Row) =>
    query(() => {
      const row = toRow({ id: table.length + 1, ...attributes })
      table.push(row)

      return row
    })

  const changePending = (payment: Row, changes: Row) =>
    query(() => {
      if (payment.status !== 'pending') return false

      Object.assign(payment, changes)

      return true
    })

  const authNonceRepository = {
    create: (address: string, nonce: string, _lifetimeMs: number, permit: Row) => insert(nonces, { address, nonce, used: false, signature: null, permit_used: false, spent: '0', ...permit }),
    byRequest: (address: string, nonce: string) => query(() => nonces.find((row) => row.address === address && row.nonce === nonce && !row.used) ?? null),
    byId: (id: number) => query(() => nonces.find((row) => row.id === id) ?? null),
    alreadySignedIn: (authNonce: Row) =>
      query(() => nonces.some((row) => row.address === authNonce.address && row.used && row.permit_nonce === authNonce.permit_nonce && row.deadline === authNonce.deadline && row.session_cap === authNonce.session_cap)),
    startSession: (authNonce: Row, signature: string) => authNonce.update({ used: true, signature }),
    endSession: (address: string, id: number) => query(() => void nonces.filter((row) => row.address === address && row.id === id).forEach((row) => (row.signature = null))),
    activeSession: (address: string) => query(() => [...nonces].reverse().find((row) => row.address === address && row.used && row.signature) ?? null),
    recordSpend: (authNonce: Row, amount: bigint) => authNonce.update({ spent: String(BigInt(authNonce.spent) + amount), permit_used: true }),
  }
  const playerRepository = { findOrCreate: async () => ({ created: true }), byAddress: async () => null, markFirstSpend: async () => undefined }
  const paymentRepository = {
    create: async (attributes: Row) => {
      if (payments.some((row) => row.payer === attributes.payer && row.nonce === attributes.nonce)) throw new Error('payments_payer_nonce must be unique')

      return insert(payments, attributes)
    },
    markSigned: (payment: Row, hash: string, transactionNonce: number) => payment.update({ tx_hash: hash, meta: { ...payment.meta, transactionNonce } }),
    confirm: (payment: Row, hash: string) => changePending(payment, { status: 'confirmed', tx_hash: hash }),
    fail: (payment: Row, reason: string) => changePending(payment, { status: 'failed', error: reason }),
    openPayments: () => query(() => payments.filter((row) => row.status === 'pending')),
    hasOpenOrder: (payer: string) => query(() => payments.some((row) => row.payer === payer && row.status === 'pending')),
    hasOpenTicket: (roomCode: string) => query(() => payments.some((row) => row.room_code === roomCode && row.status === 'pending' && row.kind === 'join_room')),
    recentFailed: (payer: string) => query(() => payments.filter((row) => row.payer === payer && row.status === 'failed').length),
    publishedSince: (payer: string, kind: string) => query(() => payments.filter((row) => row.payer === payer && row.kind === kind && row.status !== 'failed').length),
    openPublications: () => query(() => payments.filter((row) => row.status === 'pending' && (row.kind === 'create_part' || row.kind === 'create_track'))),
    paidInRooms: (codes: string[]) => query(() => codes.map((code) => ({ room_code: code, total: String(payments.filter((row) => row.room_code === code && row.status === 'confirmed').reduce((sum, row) => sum + Number(row.amount), 0)) }))),
    recentPrepared: (payer: string, kind: string) => query(() => payments.filter((row) => row.payer === payer && row.kind === kind).length),
  }
  const roomRepository = {
    byCode: (code: string) => query(() => rooms.find((row) => row.code === code) ?? null),
    byId: (id: number) => query(() => rooms.find((row) => row.id === id) ?? null),
    interrupted: () => query(() => rooms.filter((row) => row.status === 'grid' || row.status === 'race')),
    codeTaken: (code: string) => query(() => rooms.some((row) => row.code === code)),
    create: (attributes: Row) => insert(rooms, { track, ...attributes }),
    players: (roomId: number) => query(() => players.filter((row) => row.room_id === roomId)),
    player: (roomId: number, address: string) => query(() => players.find((row) => row.room_id === roomId && row.address === address) ?? null),
    addPlayer: async (attributes: Row) => (await roomRepository.player(attributes.room_id, attributes.address))?.update(attributes) ?? insert(players, attributes),
    codesOnTracks: (trackIds: number[]) => query(() => rooms.filter((row) => trackIds.includes(row.track_id)).map((row) => ({ track_id: row.track_id, code: row.code }))),
    countPlayers: (roomId: number) => query(() => players.filter((row) => row.room_id === roomId).length),
  }
  const catalogRepository = {
    trackByTokenId: async (tokenId: number) => tracks.find((row) => row.token_id === tokenId) ?? track,
    tracks: async () => tracks,
    parts: async () => parts,
    tracksHeldBy: async (holder: string) => tracks.filter((row) => row.holder === holder),
    partsMadeBy: async (creator: string) => parts.filter((row) => row.creator === creator),
    partByTypeId: async (typeId: number) => parts.find((row) => row.type_id === typeId) ?? ({ type_id: typeId, name: 'Turbo', slot: 'tail', status: 'active', speed: 1, weight: 1, boost: 0, color: 1 }),
  }
  const duckRepository = {
    byAddress: async () => null,
    ownsPart: (address: string, typeId: number) => query(() => licenses.some((row) => row.address === address && row.type_id === typeId)),
    soldLicenses: (typeId: number, creator: string) => query(() => licenses.filter((row) => row.type_id === typeId && row.address !== creator).length),
    addLicense: (attributes: Row) => insert(licenses, attributes),
    addTitle: async () => undefined,
  }
  const upsert = (table: Row[], key: string, row: Row) => {
    const existing = table.find((entry) => entry[key] === row[key])

    if (existing) Object.assign(existing, row)
    else table.push(toRow({ id: 100 + table.length, ...row }))
  }
  const readContract = async (address: string, abi: any, functionName: string, args: unknown[]): Promise<any> => {
    const { publicClient } = await import('@Chain/Contracts')

    return publicClient.readContract({ address: address as `0x${string}`, abi, functionName, args })
  }
  const catalogSync = {
    syncPart: async (typeId: number) => {
      const { addresses } = await import('@Chain/Contracts')
      const { partNftAbi } = await import('@Chain/abis')
      const part = await readContract(addresses.parts, partNftAbi, 'partType', [BigInt(typeId)])
      const drawing = await readContract(addresses.parts, partNftAbi, 'drawingOf', [BigInt(typeId)])
      upsert(parts, 'type_id', { type_id: typeId, name: part.name, slot: ['wings', 'tail', 'bill'][part.slot], color: part.color, drawing, price: String(part.price), creator: part.creator.toLowerCase(), platform: part.platform, status: part.active ? 'active' : 'discontinued' })
    },
    syncTrack: async (trackId: number) => {
      const { addresses } = await import('@Chain/Contracts')
      const { trackNftAbi } = await import('@Chain/abis')
      const { bytesOf, profileOf } = await import('@Engine/Segments')
      const onChain = await readContract(addresses.tracks, trackNftAbi, 'track', [BigInt(trackId)])
      const [segments, laps] = await readContract(addresses.tracks, trackNftAbi, 'layoutOf', [BigInt(trackId), onChain.version])
      const holder = (await readContract(addresses.tracks, trackNftAbi, 'ownerOf', [BigInt(trackId)])).toLowerCase()
      upsert(tracks, 'token_id', { token_id: trackId, name: onChain.name, slug: onChain.name, segments, laps, profile: profileOf(bytesOf(segments)), holder, platform: onChain.platform, rent_price: String(onChain.rent), status: onChain.active ? 'active' : 'coming_soon', path: [], closed: true })
    },
  }
  const raceRepository = {
    nextRaceId: (roomId: number) => query(() => races.filter((row) => row.room_id === roomId).length + 1),
    create: (attributes: Row) => insert(races, { status: 'running', ...attributes }),
    finish: (race: Row, attributes: Row) => race.update(attributes),
    latest: (roomId: number) => query(() => races.filter((row) => row.room_id === roomId).at(-1) ?? null),
    settling: () => query(() => races.filter((row) => row.status === 'settling')),
    settle: (race: Row, hash: string) =>
      query(() => {
        if (race.status !== 'settling') return false

        Object.assign(race, { status: 'settled', settle_tx: hash })

        return true
      }),
    addTick: async () => undefined,
  }

  return {
    tables: { nonces, payments, rooms, players, races, licenses, parts, tracks },
    catalogSync,
    authNonceRepository,
    playerRepository,
    paymentRepository,
    roomRepository,
    catalogRepository,
    duckRepository,
    raceRepository,
  }
}
