import { MarketNames } from './MarketNames'
import { ShopService } from './ShopService'
import { syncPart, syncTrack } from '@Chain/CatalogSync'
import { catalogRepository } from '@Repositories/Catalog'
import { duckRepository } from '@Repositories/Duck'
import { paymentRepository } from '@Repositories/Payment'
import { roomRepository } from '@Repositories/Room'

const marketNames = new MarketNames(paymentRepository, catalogRepository)
const shopService = new ShopService(paymentRepository, catalogRepository, duckRepository, roomRepository, { syncPart, syncTrack }, marketNames)

export { marketNames, shopService }
