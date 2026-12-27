import Joi from 'joi'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { ShopCheckDTO } from '@DTOs/ShopDTO'
import { IShopCheck } from '@Interfaces/IShop'

export class ShopCheckRequest {
  protected request: IShopCheck

  constructor(request: IShopCheck) {
    this.request = request
  }

  public validator(): void {
    const validationScheme = Joi.object({
      speed: Joi.number().integer().min(-2).max(2).required(),
      weight: Joi.number().integer().min(-2).max(2).required(),
      boost: Joi.number().integer().min(-2).max(2).required(),
      name: Joi.string().allow('').max(64),
    })
    const { error } = validationScheme.validate(this.request, { abortEarly: false, convert: false })

    if (error) {
      throw new BadRequestException('Error Validation', { validations: error.details.map((detail) => detail.message) })
    }
  }

  public toDTO(): ShopCheckDTO {
    this.validator()

    return new ShopCheckDTO(this.request)
  }
}
