import assert from 'node:assert/strict'
import { failureOf, network, OPERATOR, run, setup, USDC } from './harness'

run('payment', async () => {
  const world = await setup()
  const { payments, rooms, players, licenses } = world.tables

  const host = await world.newPlayer(5n * USDC)
  network.lostSyncReplies = 1
  const { roomCode } = await world.openRoom(host.address)
  assert.equal(await world.balanceOf(host.address), 4n * USDC)
  assert.equal(rooms.length, 1, 'a lost reply must not lose the room')

  const joiner = await world.newPlayer(5n * USDC)
  network.badGateways = 1
  await world.join(joiner.address, roomCode)
  assert.equal(await world.balanceOf(joiner.address), 5n * USDC - 100_000n)
  assert.ok(players.some((player) => player.address === joiner.address.toLowerCase()))

  const brokenHost = await world.newPlayer(5n * USDC)
  network.brokenReplies = 1
  const broken = await world.openRoom(brokenHost.address)
  assert.equal(await world.balanceOf(brokenHost.address), 4n * USDC, 'an RPC error must not charge twice')
  assert.ok(rooms.some((room) => room.code === broken.roomCode), 'a paid room exists after an RPC error')

  const crowd = await Promise.all([1, 2, 3].map(() => world.newPlayer(5n * USDC)))
  network.brokenReplies = 1
  await Promise.all(crowd.map((player) => world.join(player.address, broken.roomCode)))

  for (const player of crowd) {
    assert.equal(await world.balanceOf(player.address), 5n * USDC - 100_000n, 'one ticket after an RPC error')
    assert.ok(players.some((row) => row.address === player.address.toLowerCase()), 'a paid player is in the room')
  }

  await world.spendOperatorNonce()
  const lateHost = await world.newPlayer(5n * USDC)
  await world.openRoom(lateHost.address)
  assert.equal(await world.balanceOf(lateHost.address), 4n * USDC, 'a refused transaction is sent again')

  const buyer = await world.newPlayer(5n * USDC)
  network.hiddenReceipts = true
  network.lostSyncReplies = 1
  assert.match(await failureOf(world.buyPart(buyer.address)), /being confirmed/)
  assert.match(await failureOf(world.buyPart(buyer.address)), /being confirmed/, 'no second payment while the first is open')
  network.hiddenReceipts = false
  await world.orderService.reconcilePayments()
  await world.orderService.reconcilePayments()
  assert.equal(await world.balanceOf(buyer.address), 4n * USDC, 'charged once')
  assert.equal(licenses.length, 1, 'the part is delivered once')
  assert.equal(payments.at(-1)!.status, 'confirmed')

  const sent = await Promise.allSettled([world.openRoom(joiner.address), world.openRoom(joiner.address)])
  assert.deepEqual(sent.map((attempt) => attempt.status).sort(), ['fulfilled', 'rejected'], 'one payment per wallet at a time')

  const changedPrice = await world.newPlayer(5n * USDC)
  assert.match(await failureOf(world.openRoom(changedPrice.address, '900000')), /rent of this track changed/)
  assert.equal(await world.balanceOf(changedPrice.address), 5n * USDC)

  const revoked = await world.newPlayer(5n * USDC)
  await world.buyPart(revoked.address)
  await world.revokeAllowance(revoked.address)
  const nonceBefore = await world.client.getTransactionCount({ address: OPERATOR })

  for (let attempt = 0; attempt < 5; attempt++) assert.match(await failureOf(world.join(revoked.address, roomCode)), /Payment failed/)

  assert.match(await failureOf(world.join(revoked.address, roomCode)), /Too many failed payments/)
  assert.equal(await world.client.getTransactionCount({ address: OPERATOR }), nonceBefore, 'a join that must fail costs the relayer no gas')
})
