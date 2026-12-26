import { Request, Response, NextFunction } from 'express'
import { IAuthRequest } from '@Interfaces/IAuthRequest'

interface RateWindow {
  count: number
  resetAt: number
}

const MAX_TRACKED_KEYS = 10_000

export const ipOf = (request: Request): string => String(request.headers['fly-client-ip'] || request.socket.remoteAddress || '')

export class RateLimitMiddleware {
  private windows = new Map<string, RateWindow>()

  constructor(private limit: number, private windowMs: number, private keyOf: (request: IAuthRequest) => string) {}

  private forgetExpired(now: number): void {
    for (const [key, rateWindow] of this.windows) if (rateWindow.resetAt <= now) this.windows.delete(key)
  }

  public handle = (request: IAuthRequest, response: Response, next: NextFunction): void => {
    const now = Date.now()
    const key = this.keyOf(request)

    if (this.windows.size >= MAX_TRACKED_KEYS) this.forgetExpired(now)

    const current = this.windows.get(key)
    const rateWindow = current && current.resetAt > now ? current : { count: 0, resetAt: now + this.windowMs }
    rateWindow.count++
    this.windows.set(key, rateWindow)

    if (rateWindow.count > this.limit) {
      response.status(429).json({ status: false, message: 'Too many requests, wait a moment and try again', data: null })

      return
    }

    next()
  }
}
