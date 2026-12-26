import express, { Express, Request, Response } from 'express'
import { authController } from '@Controllers/Auth'
import { authCheck, authIpLimit, nonceLimit, verifyLimit } from '@Middlewares/Kernel'
import { IAuthRequest } from '@Interfaces/IAuthRequest'

const authRoute: Express = express()

authRoute.post('/nonce', [authIpLimit.handle, nonceLimit.handle], (request: Request, response: Response): Promise<void> => authController.nonce(request, response))
authRoute.post('/verify', [authIpLimit.handle, verifyLimit.handle], (request: Request, response: Response): Promise<void> => authController.verify(request, response))
authRoute.post('/sign-out', [authCheck.handle], (request: IAuthRequest, response: Response): Promise<void> => authController.signOut(request, response))

export default authRoute
