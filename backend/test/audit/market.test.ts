import assert from 'node:assert/strict'
import type { PrivateKeyAccount } from 'viem/accounts'
import { failureOf, network, OPERATOR, run, setup, USDC } from './harness'

const DRAWING = '0xffc93c0878246d44341f49531a684e7844a772878d58535e8d78'
const LOOP = '0x134a2c4f2b64342823'

run('market', async () => {
  const world = await setup()
  const { payments, parts, tracks, licenses } = world.tables
  const { PublishPartRequest } = await import('@Requests/Shop/PublishPartRequest')
  const { ShopActionRequest } = await import('@Requests/Shop/ShopActionRequest')
  const { SignedShopActionRequest } = await import('@Requests/Shop/SignedShopActionRequest')
  const { CircuitPrepareRequest } = await import('@Requests/Circuit/CircuitPrepareRequest')
  const { CircuitSubmitRequest } = await import('@Requests/Circuit/CircuitSubmitRequest')

  const sheet = (creator: string, changes: Record<string, unknown> = {}) =>
    new PublishPartRequest({ creator, name: 'Sambal Tail', slot: 'tail', color: '#F25F5C', drawing: DRAWING, price: '3000000', speed: 2, weight: -1, boost: -1, ...changes } as any)
  const publish = async (creator: string, changes?: Record<string, unknown>) => world.shopService.publish(sheet(creator, changes).toDTO())
  const act = async (signer: PrivateKeyAccount, action: Record<string, unknown>, owner = signer) => {
    const body = { owner: owner.address, ...action } as any
    const prepared = (await world.shopService.prepareAction(new ShopActionRequest(body).toDTO())) as any
    const signature = await signer.signTypedData(prepared.typedData)

    return world.shopService.submitAction(new SignedShopActionRequest({ ...body, nonce: prepared.nonce, deadline: prepared.deadline, signature }).toDTO())
  }
  const build = async (signer: PrivateKeyAccount, changes: Record<string, unknown> = {}, creator = signer) => {
    const body = { creator: creator.address, segments: LOOP, laps: 2, name: 'Angkringan Loop', rent: '1000000', promise: true, ...changes } as any
    const prepared = (await world.circuitService.prepare(new CircuitPrepareRequest(body).toDTO())) as any
    const signature = await signer.signTypedData(prepared.typedData)

    return world.circuitService.submit(new CircuitSubmitRequest({ ...body, nonce: prepared.nonce, deadline: prepared.deadline, signature }).toDTO())
  }

  const creator = await world.newPlayer(5n * USDC)
  const buyer = await world.newPlayer(5n * USDC)
  const nonceBefore = await world.client.getTransactionCount({ address: OPERATOR })

  assert.match(await failureOf(publish(creator.address, { speed: 2, weight: 0, boost: 0 })), /paid with a minus/)
  assert.match(await failureOf(publish(creator.address, { speed: 3 })), /Error Validation/)
  assert.match(await failureOf(publish(creator.address, { name: 'R3d Bull Wing' })), /another name/)
  assert.match(await failureOf(publish(creator.address, { price: '999999' })), /1 to 100 USDC/)
  assert.match(await failureOf(publish(creator.address, { drawing: '0xffc93c0d1010' })), /drawing/)
  assert.equal(await world.client.getTransactionCount({ address: OPERATOR }), nonceBefore, 'a refused part costs no gas')

  const { typeId } = await publish(creator.address)
  assert.equal(parts.at(-1)!.drawing, DRAWING)
  assert.equal(licenses.filter((row) => row.type_id === typeId && row.address === creator.address.toLowerCase()).length, 1, 'the creator has the free licence')
  assert.equal(await world.balanceOf(creator.address), 5n * USDC, 'publishing is free')
  await world.buyPart(buyer.address, typeId)
  assert.equal(await world.balanceOf(buyer.address), 2n * USDC)
  assert.match(await failureOf(world.buyPart(creator.address, typeId)), /already own/)
  const shop = await world.shopService.mine(creator.address.toLowerCase())
  assert.deepEqual([shop.parts[0].sold, shop.parts[0].earned], [1, '2550000'], 'the free licence is not a sale')

  await act(creator, { kind: 'part_active', id: typeId, active: false })
  assert.equal(parts.at(-1)!.status, 'discontinued')
  assert.match(await failureOf(world.buyPart(buyer.address, typeId)), /not for sale/)
  await act(creator, { kind: 'part_active', id: typeId, active: true })
  assert.equal(parts.at(-1)!.status, 'active')
  assert.match(await failureOf(act(buyer, { kind: 'part_active', id: typeId, active: false })), /not yours/)
  assert.match(await failureOf(act(buyer, { kind: 'part_active', id: typeId, active: false }, creator)), /Signature does not match/)

  assert.match(await failureOf(publish(buyer.address, { name: 'SAMBAL  TaiI' })), /already in the Market/)
  assert.equal((await world.shopService.check({ stats: { speed: 0, weight: 0, boost: 0 }, name: 'sambal tail' })).nameProblem, 'taken')
  const other = await world.newPlayer(0n)
  const race = await Promise.allSettled([publish(buyer.address, { name: 'Same Name' }), publish(other.address, { name: 'same name' })])
  assert.deepEqual(race.map((attempt) => attempt.status).sort(), ['fulfilled', 'rejected'], 'two wallets cannot take one name together')
  assert.match(await failureOf(build(other, { name: 'Sambal Tail' })), /already in the Market/)

  const together = await Promise.allSettled([publish(creator.address, { name: 'Second' }), publish(creator.address, { name: 'Second' })])
  assert.deepEqual(together.map((attempt) => attempt.status).sort(), ['fulfilled', 'rejected'], 'one part at a time')
  await publish(creator.address, { name: 'Third' })
  assert.match(await failureOf(publish(creator.address, { name: 'Fourth' })), /3 parts a day/)

  network.hiddenReceipts = true
  network.lostSyncReplies = 1
  assert.match(await failureOf(publish(buyer.address, { name: 'Lost Reply' })), /being confirmed/)
  network.hiddenReceipts = false
  await world.orderService.reconcilePayments()
  await world.orderService.reconcilePayments()
  const recovered = parts.filter((part) => part.name === 'Lost Reply')
  assert.equal(recovered.length, 1, 'recovery finishes the part once')
  assert.equal(licenses.filter((row) => row.type_id === recovered[0].type_id).length, 1)
  assert.equal(payments.at(-1)!.status, 'confirmed')

  network.brokenReplies = 1
  await publish(buyer.address, { name: 'Broken Reply' })
  const typeCount = await world.typeCount()
  assert.equal(parts.filter((part) => part.name === 'Broken Reply').length, 1, 'the part is there after an RPC error')
  assert.equal(Number(typeCount), parts.at(-1)!.type_id + 1, 'the chain has the part once')
  const shopper = await world.newPlayer(5n * USDC)
  network.brokenReplies = 1
  await world.buyPart(shopper.address, typeId)
  assert.equal(await world.balanceOf(shopper.address), 2n * USDC, 'the part is paid once')
  assert.equal(licenses.filter((row) => row.type_id === typeId && row.address === shopper.address.toLowerCase()).length, 1, 'the paid part arrives after an RPC error')
  const creatorBefore = await world.balanceOf(creator.address)
  network.brokenReplies = 1
  await world.withdraw(creator)
  assert.equal((await world.balanceOf(creator.address)) - creatorBefore, 5_100_000n, 'withdrawn once after an RPC error')
  assert.equal(payments.at(-1)!.status, 'confirmed')
  assert.match(await failureOf(build(creator, { name: 'Loop <1>' })), /plain letters/)
  assert.match(await failureOf(build(creator, { name: 'Spa' })), /real circuit/)
  assert.match(await failureOf(build(creator, { segments: '0x0f0f0f' })), /does not close/)
  assert.match(await failureOf(build(creator, { promise: false })), /Error Validation/)
  assert.match(await failureOf(build(buyer, {}, creator)), /Signature does not match/)
  const { trackId } = await build(creator)
  const circuit = tracks.find((track) => track.token_id === trackId)!
  assert.equal(circuit.holder, creator.address.toLowerCase())
  await act(creator, { kind: 'track_rent', id: trackId, rent: '2500000' })
  assert.equal(circuit.rent_price, '2500000')
  assert.match(await failureOf(act(creator, { kind: 'track_rent', id: trackId, rent: '99999' })), /0.10 to 100/)
  await act(creator, { kind: 'track_active', id: trackId, active: false })
  assert.equal(circuit.status, 'coming_soon')
  await act(creator, { kind: 'track_active', id: trackId, active: true })
  assert.equal(circuit.status, 'active')

  for (const name of ['Loop Two', 'Loop Three']) await build(creator, { name })

  assert.match(await failureOf(build(creator, { name: 'Loop Four' })), /3 circuits a day/)

  assert.match(await failureOf(act(creator, { kind: 'part_active', id: typeId, active: true })), /already like that/)
  assert.match(await failureOf(act(creator, { kind: 'track_active', id: trackId, active: true })), /already like that/)
  assert.match(await failureOf(act(creator, { kind: 'track_rent', id: trackId, rent: '2500000' })), /already like that/)
  const changesToday = payments.filter((row) => row.payer === creator.address.toLowerCase() && row.kind === 'shop_update' && row.status !== 'failed').length

  for (let change = changesToday; change < 20; change++) await act(creator, { kind: 'track_rent', id: trackId, rent: String(1_000_000 + change) })

  assert.match(await failureOf(act(creator, { kind: 'track_rent', id: trackId, rent: '3000000' })), /20 changes a day/)
})
