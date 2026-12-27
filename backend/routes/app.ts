import http from 'http'
import express, { Express, Request, Response } from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import swaggerUI from 'swagger-ui-express'
import YAML from 'yamljs'
import path from 'path'
import { Server } from 'socket.io'
import '@Models/index'
import { connectDatabase } from '@config/database'
import { env } from '@config/env'
import { rpcStats } from '@Chain/RpcStats'
import { startCatalogSync } from '@Chain/CatalogSync'
import { startRelayerHealth } from '@Chain/RelayerHealth'
import { orderService } from '@Services/Order'
import { raceService } from '@Services/Race'
import { registerRaceGateway } from '@Sockets/RaceGateway'
import authRoutes from '@routes/auth/api'
import meRoutes from '@routes/me/api'
import catalogRoutes from '@routes/catalog/api'
import ordersRoutes from '@routes/orders/api'
import roomsRoutes from '@routes/rooms/api'
import withdrawRoutes from '@routes/withdraw/api'
import shopRoutes from '@routes/shop/api'
import circuitRoutes from '@routes/circuits/api'

const RECOVERY_INTERVAL_MS = 60_000
const SHUTDOWN_TIMEOUT_MS = 280_000

const swaggerDocuments = YAML.load(path.join(__dirname, '..', 'api-duckwek-docs.yaml'))

const app: Express = express()
const server = http.createServer(app)
const origin = env.corsOrigins.includes('*') ? true : env.corsOrigins
const io = new Server(server, { cors: { origin }, transports: ['websocket', 'polling'], pingInterval: 10_000 })

app.use(cors({ origin }))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

app.get('/', (_request: Request, response: Response): void => {
  response.status(200).json({ message: 'DuckWek API · live duck racing on Monad' })
})

app.get('/api/health', (_request: Request, response: Response): void => {
  response.status(200).json({ status: true, data: { chain: env.chainId, sockets: io.engine.clientsCount, rpc: rpcStats() } })
})

app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocuments))
app.use('/api/auth', authRoutes)
app.use('/api/me', meRoutes)
app.use('/api/catalog', catalogRoutes)
app.use('/api/orders', ordersRoutes)
app.use('/api/rooms', roomsRoutes)
app.use('/api/withdraw', withdrawRoutes)
app.use('/api/shop', shopRoutes)
app.use('/api/circuits', circuitRoutes)

registerRaceGateway(io)

console.log(`
  |        API ENDPOINT           | METHOD |          DESCRIPTION                 |
  |-------------------------------|--------|--------------------------------------|
  | /api/auth/nonce               |  POST  | The session permit to sign (once)    |
  | /api/auth/verify              |  POST  | Verify the permit, JWT               |
  | /api/auth/sign-out            |  POST  | End the session on the server        |
  | /api/me                       |  GET   | Profile: duck, USDC, parts, titles   |
  | /api/me/duck                  |  PUT   | Save the duck (profile)              |
  | /api/catalog/tracks           |  GET   | Tracks                               |
  | /api/catalog/parts            |  GET   | Parts + track fit                    |
  | /api/orders                   |  POST  | Pay under the session, relayer gas   |
  | /api/rooms/:code              |  GET   | Room state                           |
  | /api/rooms/:code/loadout      |  PUT   | Part for this room                   |
  | /api/rooms/:code/start        |  POST  | Host starts the race                 |
  | /api/withdraw/prepare|submit  |  POST  | Pull payout of earnings (gasless)    |
  | /api/shop/*                   |        | Make, sell and stop parts, my shop   |
  | /api/circuits/*               |  POST  | Check, sign and publish a circuit    |
  | socket.io  room:watch         |        | Lobby + race ticks (1 per step)      |
`)

const recover = async (): Promise<void> => {
  try {
    await orderService.reconcilePayments()
    await raceService.settlePending()
  } catch (error) {
    console.error('[recovery]', (error as Error).name)
  } finally {
    setTimeout(recover, RECOVERY_INTERVAL_MS)
  }
}

const shutdown = async (): Promise<void> => {
  console.log('[server]: Stopping, waiting for running races')
  await raceService.shutdown(SHUTDOWN_TIMEOUT_MS)

  process.exit(0)
}

const boot = async () => {
  await connectDatabase()
  await startCatalogSync()
  await startRelayerHealth()
  await raceService.recoverInterrupted()
  await recover()
  process.once('SIGTERM', shutdown)

  server.listen(env.port, () => console.log(`[server]: Server is running at http://localhost:${env.port}`))
}

boot().catch((error) => {
  console.error(error)
  process.exit(1)
})

export { app, server, io }
