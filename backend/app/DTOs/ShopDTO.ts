import type { Address, Hex } from 'viem'
import type { PartSlot } from '@Models/PartType'
import { IPublishPart, IShopAction, IShopCheck, ISignedShopAction, ShopActionKind } from '@Interfaces/IShop'

export class ShopCheckDTO {
  public stats: { speed: number; weight: number; boost: number }
  public name: string | null
  constructor(input: IShopCheck) {
    this.stats = { speed: input.speed, weight: input.weight, boost: input.boost }
    this.name = input.name ?? null
  }
}

export class PublishPartDTO {
  public creator: Address
  public name: string
  public slot: PartSlot
  public color: number
  public drawing: Hex
  public price: bigint
  public stats: { speed: number; weight: number; boost: number }
  constructor(input: IPublishPart) {
    this.creator = input.creator.toLowerCase() as Address
    this.name = input.name.trim()
    this.slot = input.slot
    this.color = parseInt(input.color.slice(1), 16)
    this.drawing = input.drawing.toLowerCase() as Hex
    this.price = BigInt(input.price)
    this.stats = { speed: input.speed, weight: input.weight, boost: input.boost }
  }
}

export class ShopActionDTO {
  public owner: Address
  public kind: ShopActionKind
  public id: number
  public active: boolean
  public rent: bigint
  constructor(input: IShopAction) {
    this.owner = input.owner.toLowerCase() as Address
    this.kind = input.kind
    this.id = input.id
    this.active = input.active ?? false
    this.rent = BigInt(input.rent ?? 0)
  }
}

export class SignedShopActionDTO extends ShopActionDTO {
  public nonce: bigint
  public deadline: bigint
  public signature: Hex
  constructor(input: ISignedShopAction) {
    super(input)
    this.nonce = BigInt(input.nonce)
    this.deadline = BigInt(input.deadline)
    this.signature = input.signature as Hex
  }
}
