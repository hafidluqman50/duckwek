import { CircuitService } from './CircuitService'
import { syncPart, syncTrack } from '@Chain/CatalogSync'
import { paymentRepository } from '@Repositories/Payment'
import { marketNames } from '@Services/Shop'

const circuitService = new CircuitService(paymentRepository, { syncPart, syncTrack }, marketNames)

export { circuitService }
