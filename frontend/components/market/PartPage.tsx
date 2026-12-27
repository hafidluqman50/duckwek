'use client'

import { useSession } from '@/contexts/SessionContext'
import { Button } from '@/components/ui/kit'
import { shortUsdc } from '@/lib/config'
import { SLOTS } from '@/lib/partDrawing'
import { signedNumber, type Part } from '@/lib/types'
import { byLine, FitList, Heading, Page, Panel, PartPicture, POWER_NAMES, type DuckStyle } from './pieces'

interface PartProps {
  part: Part
  duck: DuckStyle
  busy: boolean
  onBuy: (typeId: number) => void
  onEquip: (typeId: number | null) => void
}

export function PartPage(props: PartProps) {
  return <Page footer={<PartButton {...props} />}><PartDetails {...props} /></Page>
}

export function PartDetails({ part, duck }: PartProps) {
  const { me, tracks } = useSession()

  return (
    <>
      <PartPicture art={part} duck={duck} height={214} duckWidth={210} radius={24} framed caption={`On your duck, ${duck.name}`} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Heading size={34}>{part.name}</Heading>
        <div style={{ fontWeight: 700, fontSize: 15 }}>{SLOTS[part.slot].label} · {byLine(part.creator, part.platform, me?.address)}</div>
      </div>
      <Panel>{POWER_NAMES.map((stat) => <PowerBar key={stat} name={stat} value={part[stat]} />)}</Panel>
      <FitList fit={part.fit} tracks={tracks} />
      <div style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.45 }}>A licence NFT that is yours to keep.</div>
    </>
  )
}

function PowerBar({ name, value }: { name: string; value: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontWeight: 900, fontSize: 15 }}>
      <span style={{ width: 62, textTransform: 'capitalize' }}>{name}</span>
      <span aria-hidden style={{ position: 'relative', flex: 1, height: 14, borderRadius: 99, background: '#120B2E' }}>
        <span style={{ position: 'absolute', top: 0, bottom: 0, left: `${value < 0 ? 50 + value * 25 : 50}%`, width: `${Math.abs(value) * 25}%`, borderRadius: 99, background: value < 0 ? '#F25F5C' : '#B8F35A' }} />
        <span style={{ position: 'absolute', left: '50%', top: -3, width: 2, height: 20, background: '#C9B8FF' }} />
      </span>
      <span style={{ width: 26, textAlign: 'right' }}>{signedNumber(value)}</span>
    </div>
  )
}

export function PartButton({ part, duck, busy, onBuy, onEquip }: PartProps) {
  const { me } = useSession()
  const isOwned = !!me?.parts.includes(part.typeId)
  const isWorn = duck.equippedPartTypeId === part.typeId
  const isTooExpensive = !!me && BigInt(me.usdc) < BigInt(part.price)

  if (!isOwned && isTooExpensive) return <Button disabled fontSize={18}>Not enough USDC · costs {shortUsdc(part.price)}</Button>

  if (!isOwned) return <Button disabled={busy} fontSize={18} onClick={() => onBuy(part.typeId)}>{busy ? 'Buying…' : `Buy for ${shortUsdc(part.price)} USDC`}</Button>

  return <Button tone={isWorn ? 'white' : 'lime'} fontSize={18} onClick={() => onEquip(isWorn ? null : part.typeId)}>{isWorn ? 'On your duck. Take off' : 'Put on my duck'}</Button>
}
