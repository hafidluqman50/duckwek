import assert from 'node:assert/strict'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { run, setup, USDC, waitUntil } from './harness'

run('testnet race', async () => {
  assert.equal(process.env.CHAIN_ID, '10143', 'this test spends relayer gas and runs on Monad testnet only')

  const world = await setup('configured')
  const { relayer } = await import('@Chain/Relayer')
  const { payments, races } = world.tables
  const [host, equipped, plain] = Array.from({ length: 3 }, () => privateKeyToAccount(generatePrivateKey()))

  for (const player of [host, equipped, plain]) await world.signIn(player)

  await world.buyPart(equipped.address)
  assert.equal(await world.balanceOf(equipped.address), 4n * USDC, 'the welcome balance paid for the part')

  const equippedAddress = equipped.address.toLowerCase()
  world.repositories.duckRepository.byAddress = async (address: string) =>
    address === equippedAddress ? { name: 'Equipped', template: 'sprint', equipped_part_type_id: 1, body_color: '#FFFFFF', bill_color: '#FFFFFF', cosmetics: {}, races: 0, titles: 0, best_rank: null, status: 'egg', update: async () => undefined } : null

  const { roomCode } = await world.openRoom(host.address)
  await world.signIn(equipped)
  await Promise.all([world.join(equipped.address, roomCode), world.join(plain.address, roomCode)])
  assert.equal(await world.balanceOf(plain.address), 5n * USDC - 100_000n)

  await world.raceService.start(roomCode, host.address.toLowerCase())
  await waitUntil('the race settles', () => world.roomRow(roomCode).status === 'closed', 120_000)
  assert.equal(races[0].status, 'settled')
  assert.equal(await relayer.isRoomOpen(Number(world.roomRow(roomCode).chain_room_id)), false)

  for (const payment of payments) {
    const receipt = await world.client.getTransactionReceipt({ hash: payment.tx_hash })
    const transaction = await world.client.getTransaction({ hash: payment.tx_hash })
    console.log(payment.kind, payment.status, `gas limit ${transaction.gas}`, `gas used ${receipt.gasUsed}`)
  }
})
