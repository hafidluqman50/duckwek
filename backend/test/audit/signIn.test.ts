import assert from 'node:assert/strict'
import { decodeFunctionData, serializeSignature } from 'viem'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { failureOf, network, RPC_SECRET, run, setup, sleep, USDC } from './harness'

run('sign-in', async () => {
  const world = await setup()
  const { AuthController } = await import('@Controllers/Auth/AuthController')
  const { verifyToken } = await import('@Middlewares/AuthenticationMiddleware')
  const { raceAbi } = await import('@Chain/abis')
  const victim = privateKeyToAccount(generatePrivateKey())

  let reply = ''
  network.isRateLimited = true
  const response = { status: () => response, json: (body: unknown) => (reply = JSON.stringify(body)) } as any
  await new AuthController(world.authService).nonce({ body: { address: victim.address } } as any, response)
  network.isRateLimited = false
  assert.ok(reply.includes('Something went wrong') && !reply.includes(RPC_SECRET), 'an RPC failure must not show the RPC key')

  const honest = await world.requestSession(victim.address)
  await world.requestSession(victim.address, USDC, 3600)
  const honestSignature = await world.signSession(victim, honest.session)
  const signedIn = await world.verifySession(victim.address, honestSignature, honest.requestId)
  const session = verifyToken(signedIn.token)
  assert.equal(session?.address, victim.address.toLowerCase(), 'a request from someone else must not block the sign-in')

  const { code } = await world.newRoom()
  const used = world.tables.nonces.find((nonce) => nonce.id === session!.sessionId)!
  await sleep(1100)
  const replay = await world.requestSession(victim.address, BigInt(used.session_cap), Number(used.deadline) - Math.floor(Date.now() / 1000))
  assert.equal(String(replay.session.message.deadline), used.deadline, 'the attacker rebuilt the same message')
  assert.match(await failureOf(world.verifySession(victim.address, honestSignature, replay.requestId)), /already used/)

  const joiner = await world.newPlayer(USDC)
  await world.join(joiner.address, code)
  const joined = await world.client.getBlock({ includeTransactions: true })
  const { args } = decodeFunctionData({ abi: raceAbi, data: joined.transactions[0].input }) as any
  const permit = args[2][0]
  const stolen = serializeSignature({ r: permit.r, s: permit.s, v: BigInt(permit.v) })
  const again = await world.requestSession(joiner.address, permit.value, Number(permit.deadline) - Math.floor(Date.now() / 1000))
  assert.notEqual(await failureOf(world.verifySession(joiner.address, stolen, again.requestId)), 'accepted', 'a permit copied from the chain must not sign in')

  await world.mint(victim.address, 5n * USDC)
  await world.authService.signOut(session!.address, session!.sessionId)
  assert.match(await failureOf(world.buyPart(victim.address)), /[Cc]onnect|[Ss]ession/, 'no order may be paid after sign-out')

  await world.signIn(victim, 6n * USDC)
  await world.buyPart(victim.address)
  assert.equal(await world.balanceOf(victim.address), 4n * USDC, 'the player can sign in and pay again')
})
