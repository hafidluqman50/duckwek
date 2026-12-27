import Joi from 'joi'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { CircuitSubmitDTO } from '@DTOs/CircuitDTO'
import { ICircuitSubmit } from '@Interfaces/ICircuit'

export class CircuitSubmitRequest {
  protected request: ICircuitSubmit

  constructor(request: ICircuitSubmit) {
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
      nonce: Joi.string().pattern(/^[0-9]{1,20}$/).required(),
      deadline: Joi.string().pattern(/^[0-9]{1,12}$/).required(),
      signature: Joi.string().pattern(/^0x[0-9a-fA-F]+$/).max(4096).required(),
    })
    const { error } = validationScheme.validate(this.request, { abortEarly: false, convert: false })

    if (error) {
      throw new BadRequestException('Error Validation', { validations: error.details.map((detail) => detail.message) })
    }
  }

  public toDTO(): CircuitSubmitDTO {
    this.validator()

    return new CircuitSubmitDTO(this.request)
  }
}
