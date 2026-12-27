import { ShopController } from './ShopController'
import { shopService } from '@Services/Shop'

const shopController = new ShopController(shopService)

export { shopController }
