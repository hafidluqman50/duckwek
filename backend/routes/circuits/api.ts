import express, { Express, Response } from 'express'
import { circuitController } from '@Controllers/Circuit'
import { authCheck, publishLimit, shopCheckLimit } from '@Middlewares/Kernel'
import { IAuthRequest } from '@Interfaces/IAuthRequest'

const circuitRoute: Express = express()

circuitRoute.post('/check', [authCheck.handle, shopCheckLimit.handle], (request: IAuthRequest, response: Response): Promise<void> => circuitController.check(request, response))
circuitRoute.post('/prepare', [authCheck.handle, publishLimit.handle], (request: IAuthRequest, response: Response): Promise<void> => circuitController.prepare(request, response))
circuitRoute.post('/submit', [authCheck.handle, publishLimit.handle], (request: IAuthRequest, response: Response): Promise<void> => circuitController.submit(request, response))

export default circuitRoute
