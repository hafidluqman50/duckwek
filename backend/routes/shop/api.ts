import express, { Express, Response } from 'express'
import { shopController } from '@Controllers/Shop'
import { authCheck, publishLimit, shopCheckLimit } from '@Middlewares/Kernel'
import { IAuthRequest } from '@Interfaces/IAuthRequest'

const shopRoute: Express = express()

shopRoute.get('/mine', [authCheck.handle], (request: IAuthRequest, response: Response): Promise<void> => shopController.mine(request, response))
shopRoute.post('/check', [authCheck.handle, shopCheckLimit.handle], (request: IAuthRequest, response: Response): Promise<void> => shopController.check(request, response))
shopRoute.post('/parts', [authCheck.handle, publishLimit.handle], (request: IAuthRequest, response: Response): Promise<void> => shopController.publish(request, response))
shopRoute.post('/actions/prepare', [authCheck.handle, publishLimit.handle], (request: IAuthRequest, response: Response): Promise<void> => shopController.prepareAction(request, response))
shopRoute.post('/actions/submit', [authCheck.handle, publishLimit.handle], (request: IAuthRequest, response: Response): Promise<void> => shopController.submitAction(request, response))

export default shopRoute
