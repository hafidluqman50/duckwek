import type { PartSlot } from '@Models/PartType'

export type ShopActionKind = 'part_active' | 'track_active' | 'track_rent'

export interface IShopCheck {
  speed: number
  weight: number
  boost: number
  name?: string
}

export interface IPublishPart extends IShopCheck {
  creator: string
  name: string
  slot: PartSlot
  color: string
  drawing: string
  price: string
}

export interface IShopAction {
  owner: string
  kind: ShopActionKind
  id: number
  active?: boolean
  rent?: string
}

export interface ISignedShopAction extends IShopAction {
  nonce: string
  deadline: string
  signature: string
}
