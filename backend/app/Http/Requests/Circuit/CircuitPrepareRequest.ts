import Joi from 'joi'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { CircuitPrepareDTO } from '@DTOs/CircuitDTO'
import { ICircuitPrepare } from '@Interfaces/ICircuit'

export class CircuitPrepareRequest {
  protected request: ICircuitPrepare

  constructor(request: ICircuitPrepare) {
    this.request = request
  }

  public validator(): void {
    const validationScheme = Joi.object({
      segments: Joi.string().pattern(/^0x([0-9a-fA-F]{2}){1,96}$/).required(),
      laps: Joi.number().integer().min(1).max(9).required(),
      creator: Joi.string().pattern(/^0x[0-9a-fA-F]{40}$/).required(),
      name: Joi.string().max(64).required(),
      rent: Joi.string().pattern(/^[0-9]{1,12}$/).required(),
      promise: Joi.boolean().valid(true).required(),
    })
    const { error } = validationScheme.validate(this.request, { abortEarly: false, convert: false })

    if (error) {
      throw new BadRequestException('Error Validation', { validations: error.details.map((detail) => detail.message) })
    }
  }

  public toDTO(): CircuitPrepareDTO {
    this.validator()

    return new CircuitPrepareDTO(this.request)
  }
}
