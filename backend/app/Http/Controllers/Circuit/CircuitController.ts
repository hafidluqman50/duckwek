import { Response } from 'express'
import { BaseController } from '@Controllers/BaseController'
import { CircuitService } from '@Services/Circuit/CircuitService'
import { CircuitCheckRequest } from '@Requests/Circuit/CircuitCheckRequest'
import { CircuitPrepareRequest } from '@Requests/Circuit/CircuitPrepareRequest'
import { CircuitSubmitRequest } from '@Requests/Circuit/CircuitSubmitRequest'
import { IAuthRequest } from '@Interfaces/IAuthRequest'

export class CircuitController extends BaseController {
  constructor(public circuitService: CircuitService) {
    super()
  }

  public async check(request: IAuthRequest, response: Response): Promise<void> {
    try {
      const { segments, laps } = request.body

      this.ok(response, 'Checked', this.circuitService.check(new CircuitCheckRequest({ segments, laps }).toDTO()))
    } catch (error) {
      this.fail(response, error)
    }
  }

  public async prepare(request: IAuthRequest, response: Response): Promise<void> {
    try {
      const { segments, laps, name, rent, promise } = request.body

      this.ok(response, 'Sign the circuit', await this.circuitService.prepare(new CircuitPrepareRequest({ creator: request.address!, segments, laps, name, rent, promise }).toDTO()))
    } catch (error) {
      this.fail(response, error)
    }
  }

  public async submit(request: IAuthRequest, response: Response): Promise<void> {
    try {
      const { segments, laps, name, rent, promise, nonce, deadline, signature } = request.body
      const circuit = new CircuitSubmitRequest({ creator: request.address!, segments, laps, name, rent, promise, nonce, deadline, signature }).toDTO()

      this.ok(response, 'Published', await this.circuitService.submit(circuit))
    } catch (error) {
      this.fail(response, error)
    }
  }
}
