export class AuthVerifyDTO {
  public address: string
  public signature: `0x${string}`
  public requestId: string
  constructor(input: { address: string; signature: string; requestId: string }) {
    this.address = input.address.toLowerCase()
    this.signature = input.signature as `0x${string}`
    this.requestId = input.requestId
  }
}
