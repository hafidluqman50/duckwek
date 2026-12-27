export interface ICircuitCheck {
  segments: string
  laps: number
}

export interface ICircuitPrepare extends ICircuitCheck {
  creator: string
  name: string
  rent: string
  promise: boolean
}

export interface ICircuitSubmit extends ICircuitPrepare {
  nonce: string
  deadline: string
  signature: string
}
