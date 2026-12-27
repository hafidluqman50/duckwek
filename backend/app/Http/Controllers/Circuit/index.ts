import { CircuitController } from './CircuitController'
import { circuitService } from '@Services/Circuit'

const circuitController = new CircuitController(circuitService)

export { circuitController }
