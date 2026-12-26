import assert from 'node:assert/strict'
import { failureOf, network, run, setup, sleep, USDC, waitUntil } from './harness'

run('race', async () => {
  const world = await setup()
  const { races } = world.tables
  const { raceService } = world

  const doubled = await world.newRoom()
  const starts = await Promise.allSettled([raceService.start(doubled.code, doubled.host), raceService.start(doubled.code, doubled.host)])
  assert.deepEqual(starts.map((start) => start.status).sort(), ['fulfilled', 'rejected'])
  await waitUntil('the race runs', () => raceService.status(doubled.code) === 'race')
  assert.ok(raceService.cheer(doubled.code, doubled.host), 'the host can cheer')
  await waitUntil('the race settles', () => world.roomRow(doubled.code).status === 'closed')

  const crowded = await world.newRoom()
  const crowd = await Promise.all(Array.from({ length: 24 }, () => world.newPlayer(USDC)))
  const crowdJoins = await Promise.allSettled(crowd.map((player) => world.join(player.address, crowded.code)))
  assert.equal(crowdJoins.filter((attempt) => attempt.status === 'fulfilled').length, 19, 'a room of 20 holds the host and 19 players')

  const late = await world.newRoom()
  const latePlayers = await Promise.all(Array.from({ length: 12 }, () => world.newPlayer(USDC)))
  const lateJoins = latePlayers.map(async (player, index) => {
    await sleep(index * 8)

    return world.join(player.address, late.code)
  })
  await sleep(30)
  const [lateResults] = await Promise.all([Promise.allSettled(lateJoins), raceService.start(late.code, late.host)])
  const racing = new Set(raceService.grid(late.code)!.entrants.map((entrant) => entrant.address))

  for (const [index, player] of latePlayers.entries()) {
    const hasJoined = lateResults[index].status === 'fulfilled'
    assert.equal(racing.has(player.address.toLowerCase()), hasJoined, 'who paid races, who was refused does not')
    assert.equal(await world.balanceOf(player.address), hasJoined ? USDC - 100_000n : USDC)
  }

  await waitUntil('the late race settles', () => world.roomRow(late.code).status === 'closed')

  const lost = await world.newRoom()
  network.lostSyncReplies = 1
  await raceService.start(lost.code, lost.host)
  await waitUntil('a lost start reply does not stop the race', () => raceService.status(lost.code) === 'race')
  await raceService.shutdown(20_000)
  assert.equal(world.roomRow(lost.code).status, 'closed', 'a shutdown waits for the race')
  assert.match(await failureOf(raceService.start(crowded.code, crowded.host)), /restarting/)

  const restarted = world.createRaceService()
  const stopped = await world.newRoom()
  await world.roomRow(stopped.code).update({ status: 'grid' })
  await restarted.recoverInterrupted()
  assert.equal(world.roomRow(stopped.code).status, 'lobby', 'a room that never started opens again')

  const settled = races.find((race) => race.room_id === world.roomRow(lost.code).id)!
  const { settle_tx: finalizeHash } = settled
  await settled.update({ status: 'settling', settle_tx: null })
  await restarted.settlePending()
  assert.equal(settled.status, 'settled')
  assert.equal(settled.settle_tx, finalizeHash, 'a result already on chain is found, not sent twice')
})
