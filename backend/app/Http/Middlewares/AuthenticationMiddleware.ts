import { Response, NextFunction } from 'express'
import jwt, { JwtPayload } from 'jsonwebtoken'
import { env } from '@config/env'
import { IAuthRequest } from '@Interfaces/IAuthRequest'

export interface TokenSession {
  address: `0x${string}`
  sessionId: number
}

export const verifyToken = (token: string): TokenSession | null => {
  try {
    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload

    if (typeof decoded.address !== 'string' || decoded.chainId !== env.chainId || !Number.isInteger(decoded.sessionId)) return null

    return { address: decoded.address.toLowerCase() as `0x${string}`, sessionId: decoded.sessionId }
  } catch {
    return null
  }
}

export class AuthenticationMiddleware {
  public handle(request: IAuthRequest, response: Response, next: NextFunction): void {
    const header = request.headers['authorization']

    if (!header) {
      response.status(401).send({ status: false, message: 'Error', data: { errors: 'Unauthorized' } })

      return
    }

    const [scheme, token] = String(header).split(' ')

    if (scheme !== 'Bearer' || !token) {
      response.status(403).send({ status: false, message: 'Error', data: { errors: 'Incorrect Format Token!' } })

      return
    }

    const session = verifyToken(token)

    if (!session) {
      response.status(401).send({ status: false, message: 'Error', data: { errors: 'Session expired, sign in again' } })

      return
    }

    request.address = session.address
    request.sessionId = session.sessionId
    next()
  }
}
