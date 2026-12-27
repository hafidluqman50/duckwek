import Joi from 'joi'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { PublishPartDTO } from '@DTOs/ShopDTO'
import { IPublishPart } from '@Interfaces/IShop'

export class PublishPartRequest {
  protected request: IPublishPart

  constructor(request: IPublishPart) {
    this.request = request
  }

  public validator(): void {
    const validationScheme = Joi.object({
      creator: Joi.string().pattern(/^0x[0-9a-fA-F]{40}$/).required(),
      name: Joi.string().max(64).required(),
      slot: Joi.string().valid('wings', 'tail', 'bill').required(),
      color: Joi.string().pattern(/^#[0-9a-fA-F]{6}$/).required(),
      drawing: Joi.string().pattern(/^0x[0-9a-fA-F]{8,104}$/).required(),
      price: Joi.string().pattern(/^[0-9]{1,12}$/).required(),
      speed: Joi.number().integer().min(-2).max(2).required(),
      weight: Joi.number().integer().min(-2).max(2).required(),
      boost: Joi.number().integer().min(-2).max(2).required(),
    })
    const { error } = validationScheme.validate(this.request, { abortEarly: false, convert: false })

    if (error) {
      throw new BadRequestException('Error Validation', { validations: error.details.map((detail) => detail.message) })
    }
  }

  public toDTO(): PublishPartDTO {
    this.validator()

    return new PublishPartDTO(this.request)
  }
}
