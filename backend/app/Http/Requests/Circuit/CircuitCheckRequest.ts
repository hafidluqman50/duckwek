import Joi from 'joi'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { CircuitCheckDTO } from '@DTOs/CircuitDTO'
import { ICircuitCheck } from '@Interfaces/ICircuit'

export class CircuitCheckRequest {
  protected request: ICircuitCheck

  constructor(request: ICircuitCheck) {
    this.request = request
  }

  public validator(): void {
    const validationScheme = Joi.object({
      segments: Joi.string().pattern(/^0x([0-9a-fA-F]{2}){1,96}$/).required(),
      laps: Joi.number().integer().min(1).max(9).required(),
    })
    const { error } = validationScheme.validate(this.request, { abortEarly: false, convert: false })

    if (error) {
      throw new BadRequestException('Error Validation', { validations: error.details.map((detail) => detail.message) })
    }
  }

  public toDTO(): CircuitCheckDTO {
    this.validator()

    return new CircuitCheckDTO(this.request)
  }
}
