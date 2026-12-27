import { OrderService } from './OrderService'
import { paymentRepository } from '@Repositories/Payment'
import { roomRepository } from '@Repositories/Room'
import { catalogRepository } from '@Repositories/Catalog'
import { duckRepository } from '@Repositories/Duck'
import { shopService } from '@Services/Shop'
import { circuitService } from '@Services/Circuit'
import { authNonceRepository, playerRepository } from '@Repositories/Auth'

const orderService = new OrderService(paymentRepository, roomRepository, catalogRepository, duckRepository, authNonceRepository, playerRepository, shopService, circuitService)

export { orderService }
