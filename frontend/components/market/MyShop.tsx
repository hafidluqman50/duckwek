'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSession } from '@/contexts/SessionContext'
import { Button, Dots } from '@/components/ui/kit'
import { fetchShop, type Shop, type ShopAction, type ShopCircuit, type ShopPart } from '@/http/shop/shopApi'
import { formatUsdc, shortUsdc } from '@/lib/config'
import { CircuitPicture, Heading, Page, Panel, PartPicture, StepButton, StepValue, Sticker, ToolButton } from './pieces'
import { MAX_RENT_CENTS, MIN_RENT_CENTS, stepRent } from './rent'

const UNITS_PER_CENT = 10_000

export function MyShop({ onNewPart, onNewCircuit }: { onNewPart: () => void; onNewCircuit: () => void }) {
  const { me, say, withdraw, changeShop } = useSession()
  const [shop, setShop] = useState<Shop | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => fetchShop().then(setShop).catch((error) => say((error as Error).message, 3000)), [say])
  const hasEarnings = Number(me?.earnings || 0) > 0
  const isEmpty = !!shop && !shop.parts.length && !shop.circuits.length

  useEffect(() => {
    load()
  }, [load])

  const change = async (action: ShopAction, itemName: string) => {
    setBusy(true)
    const isChanged = await changeShop(action, itemName)

    if (isChanged) await load()

    setBusy(false)

    return isChanged
  }

  return (
    <Page>
      <Heading size={38}>My shop</Heading>
      <Panel row>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: '#C9B8FF' }}>Ready to withdraw</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 34, lineHeight: 1.1 }}>{formatUsdc(me?.earnings)} USDC</div>
        </div>
        <Button height={44} fontSize={14} disabled={!hasEarnings} onClick={withdraw} style={{ borderWidth: 3, boxShadow: '0 4px 0 #000' }}>Withdraw</Button>
      </Panel>
      {!shop && <Dots />}
      {isEmpty && <div style={{ fontWeight: 700, fontSize: 16, lineHeight: 1.4 }}>Nothing here yet. Make a part or build a circuit, and it goes straight to the Market.</div>}
      {shop?.parts.map((part) => <PartItem key={part.typeId} part={part} busy={busy} onChange={change} />)}
      {shop?.circuits.map((circuit) => <CircuitItem key={circuit.trackId} circuit={circuit} busy={busy} onChange={change} />)}
      <div style={{ flex: 'none', display: 'flex', gap: 10, paddingBottom: 6 }}>
        <Button fontSize={16} style={{ flex: 1 }} onClick={onNewPart}>New part</Button>
        <Button fontSize={16} style={{ flex: 1 }} onClick={onNewCircuit}>New circuit</Button>
      </div>
    </Page>
  )
}

interface ItemProps { busy: boolean; onChange: (action: ShopAction, itemName: string) => Promise<boolean> }

function ItemText({ name, line, isActive }: { name: string; line: string; isActive: boolean }) {
  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, lineHeight: 1.1, overflowWrap: 'anywhere' }}>{name}</div>
      <div style={{ fontWeight: 700, fontSize: 13, color: '#5B4AB8' }}>{line}</div>
      <div style={{ alignSelf: 'flex-start', padding: '3px 9px', borderRadius: 99, background: isActive ? '#B8F35A' : '#E6E0FF', fontWeight: 900, fontSize: 13 }}>{isActive ? 'Live in Market' : 'Stopped'}</div>
    </div>
  )
}

function PartItem({ part, busy, onChange }: ItemProps & { part: ShopPart }) {
  const sales = part.sold ? `${part.sold} sold, ${formatUsdc(part.earned)} earned` : 'No sales yet'

  return (
    <Sticker>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <PartPicture art={part} width={88} height={70} duckWidth={74} />
        <ItemText name={part.name} line={`${shortUsdc(part.price)} USDC · ${sales}`} isActive={part.isActive} />
      </div>
      <ToolButton disabled={busy} onClick={() => onChange({ kind: 'part_active', id: part.typeId, active: !part.isActive }, part.name)}>{part.isActive ? 'Stop selling' : 'Sell again'}</ToolButton>
    </Sticker>
  )
}

function CircuitItem({ circuit, busy, onChange }: ItemProps & { circuit: ShopCircuit }) {
  const currentCents = Math.round(Number(circuit.rent) / UNITS_PER_CENT)
  const [newCents, setNewCents] = useState<number | null>(null)
  const rooms = circuit.rooms ? `${circuit.rooms} ${circuit.rooms > 1 ? 'rooms' : 'room'}, ${formatUsdc(circuit.earned)} earned` : 'No rooms yet'

  const saveRent = async () => {
    if (await onChange({ kind: 'track_rent', id: circuit.trackId, rent: String(newCents! * UNITS_PER_CENT) }, circuit.name)) setNewCents(null)
  }

  return (
    <Sticker>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <CircuitPicture circuit={circuit} width={88} height={70} />
        <ItemText name={circuit.name} line={`${shortUsdc(circuit.rent)} USDC rent · ${rooms}`} isActive={circuit.isActive} />
      </div>
      {newCents === null ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <ToolButton disabled={busy} onClick={() => onChange({ kind: 'track_active', id: circuit.trackId, active: !circuit.isActive }, circuit.name)}>{circuit.isActive ? 'Stop renting' : 'Rent out again'}</ToolButton>
          <ToolButton disabled={busy} onClick={() => setNewCents(currentCents)}>Change rent</ToolButton>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <StepButton label="Lower rent" sign="−" disabled={newCents <= MIN_RENT_CENTS} onClick={() => setNewCents(stepRent(newCents, -1))} />
          <StepValue>{(newCents / 100).toFixed(2)}</StepValue>
          <StepButton label="Raise rent" sign="+" disabled={newCents >= MAX_RENT_CENTS} onClick={() => setNewCents(stepRent(newCents, 1))} />
          <ToolButton disabled={busy} onClick={() => setNewCents(null)}>Cancel</ToolButton>
          <ToolButton disabled={busy || newCents === currentCents} onClick={saveRent}>Save</ToolButton>
        </div>
      )}
    </Sticker>
  )
}
