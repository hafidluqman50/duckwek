import Joi from 'joi'
import { BadRequestException } from '@Exceptions/BadRequestException'
import { SignedShopActionDTO } from '@DTOs/ShopDTO'
import { ISignedShopAction } from '@Interfaces/IShop'

export class SignedShopActionRequest {
  protected request: ISignedShopAction

  constructor(request: ISignedShopAction) {
    this.request = request
  }

  public validator(): void {
    const validationScheme = Joi.object({
      owner: Joi.string().pattern(/^0x[0-9a-fA-F]{40}$/).required(),
      kind: Joi.string().valid('part_active', 'track_active', 'track_rent').required(),
      id: Joi.number().integer().min(0).required(),
      active: Joi.boolean().when('kind', { is: 'track_rent', then: Joi.forbidden(), otherwise: Joi.required() }),
      rent: Joi.string().pattern(/^[0-9]{1,12}$/).when('kind', { is: 'track_rent', then: Joi.required(), otherwise: Joi.forbidden() }),
      nonce: Joi.string().pattern(/^[0-9]{1,20}$/).required(),
      deadline: Joi.string().pattern(/^[0-9]{1,12}$/).required(),
      signature: Joi.string().pattern(/^0x[0-9a-fA-F]+$/).max(4096).required(),
    })
    const { error } = validationScheme.validate(this.request, { abortEarly: false, convert: false })

    if (error) {
      throw new BadRequestException('Error Validation', { validations: error.details.map((detail) => detail.message) })
    }
  }

  public toDTO(): SignedShopActionDTO {
    this.validator()

    return new SignedShopActionDTO(this.request)
  }
}
