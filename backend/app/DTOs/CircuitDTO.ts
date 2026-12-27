import type { Address, Hex } from 'viem'
import { ICircuitCheck, ICircuitPrepare, ICircuitSubmit } from '@Interfaces/ICircuit'

export class CircuitCheckDTO {
  public segments: Hex
  public laps: number
  constructor(input: ICircuitCheck) {
    this.segments = input.segments.toLowerCase() as Hex
    this.laps = input.laps
  }
}

export class CircuitPrepareDTO extends CircuitCheckDTO {
  public creator: Address
  public name: string
  public rent: bigint
  constructor(input: ICircuitPrepare) {
    super(input)
    this.creator = input.creator.toLowerCase() as Address
    this.name = input.name.trim()
    this.rent = BigInt(input.rent)
  }
}

export class CircuitSubmitDTO extends CircuitPrepareDTO {
  public nonce: bigint
  public deadline: bigint
  public signature: Hex
  constructor(input: ICircuitSubmit) {
    super(input)
    this.nonce = BigInt(input.nonce)
    this.deadline = BigInt(input.deadline)
    this.signature = input.signature as Hex
  }
}
