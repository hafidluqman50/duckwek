import assert from 'node:assert/strict'
import { run, setup, sleep } from './harness'

run('limits', async () => {
  await setup()
  await import('@Models/index')
  const { RateLimitMiddleware } = await import('@Middlewares/RateLimitMiddleware')
  const { registerRaceGateway } = await import('@Sockets/RaceGateway')
  const { roomEvents } = await import('@Services/Room/RoomEvents')

  const limiter = new RateLimitMiddleware(2, 60_000, (request) => String(request.address))
  const statuses: number[] = []
  const send = (address: string) => limiter.handle({ address } as any, { status: (code: number) => (statuses.push(code), { json: () => undefined }) } as any, () => statuses.push(200))
  for (const address of ['a', 'a', 'a', 'b']) send(address)
  assert.deepEqual(statuses, [200, 200, 429, 200])

  registerRaceGateway({ on: () => undefined, to: () => ({ emit: () => undefined }) } as any)
  roomEvents.emit('duck:updated', '0x' + '1'.repeat(40))
  await sleep(1500)
})
