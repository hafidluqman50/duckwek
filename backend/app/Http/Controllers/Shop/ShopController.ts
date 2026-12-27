import { Response } from 'express'
import { BaseController } from '@Controllers/BaseController'
import { ShopService } from '@Services/Shop/ShopService'
import { PublishPartRequest } from '@Requests/Shop/PublishPartRequest'
import { ShopActionRequest } from '@Requests/Shop/ShopActionRequest'
import { ShopCheckRequest } from '@Requests/Shop/ShopCheckRequest'
import { SignedShopActionRequest } from '@Requests/Shop/SignedShopActionRequest'
import { IAuthRequest } from '@Interfaces/IAuthRequest'

export class ShopController extends BaseController {
  constructor(public shopService: ShopService) {
    super()
  }

  public async check(request: IAuthRequest, response: Response): Promise<void> {
    try {
      const { speed, weight, boost, name } = request.body

      this.ok(response, 'Checked', await this.shopService.check(new ShopCheckRequest({ speed, weight, boost, name }).toDTO()))
    } catch (error) {
      this.fail(response, error)
    }
  }

  public async publish(request: IAuthRequest, response: Response): Promise<void> {
    try {
      const { name, slot, color, drawing, price, speed, weight, boost } = request.body
      const part = new PublishPartRequest({ creator: request.address!, name, slot, color, drawing, price, speed, weight, boost }).toDTO()

      this.ok(response, 'On sale', await this.shopService.publish(part))
    } catch (error) {
      this.fail(response, error)
    }
  }

  public async prepareAction(request: IAuthRequest, response: Response): Promise<void> {
    try {
      const { kind, id, active, rent } = request.body

      this.ok(response, 'Sign the change', await this.shopService.prepareAction(new ShopActionRequest({ owner: request.address!, kind, id, active, rent }).toDTO()))
    } catch (error) {
      this.fail(response, error)
    }
  }

  public async submitAction(request: IAuthRequest, response: Response): Promise<void> {
    try {
      const { kind, id, active, rent, nonce, deadline, signature } = request.body
      const action = new SignedShopActionRequest({ owner: request.address!, kind, id, active, rent, nonce, deadline, signature }).toDTO()

      this.ok(response, 'Changed', await this.shopService.submitAction(action))
    } catch (error) {
      this.fail(response, error)
    }
  }

  public async mine(request: IAuthRequest, response: Response): Promise<void> {
    try {
      this.ok(response, 'My shop', await this.shopService.mine(request.address!))
    } catch (error) {
      this.fail(response, error)
    }
  }
}
