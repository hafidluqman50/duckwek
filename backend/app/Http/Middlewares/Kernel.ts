import { AuthenticationMiddleware } from './AuthenticationMiddleware'
import { ipOf, RateLimitMiddleware } from './RateLimitMiddleware'

const MINUTE_MS = 60_000

const authCheck = new AuthenticationMiddleware()
const authIpLimit = new RateLimitMiddleware(600, MINUTE_MS, ipOf)
const nonceLimit = new RateLimitMiddleware(10, MINUTE_MS, (request) => `${ipOf(request)}:${String(request.body?.address || '').toLowerCase()}`)
const verifyLimit = new RateLimitMiddleware(10, MINUTE_MS, (request) => `${ipOf(request)}:${String(request.body?.address || '').toLowerCase()}`)
const orderLimit = new RateLimitMiddleware(20, MINUTE_MS, (request) => request.address!)
const withdrawLimit = new RateLimitMiddleware(5, MINUTE_MS, (request) => `${request.path}:${request.address!}`)
const shopCheckLimit = new RateLimitMiddleware(60, MINUTE_MS, (request) => `${request.path}:${request.address!}`)
const publishLimit = new RateLimitMiddleware(10, MINUTE_MS, (request) => `${request.path}:${request.address!}`)

export { authCheck, authIpLimit, nonceLimit, verifyLimit, orderLimit, withdrawLimit, shopCheckLimit, publishLimit }
