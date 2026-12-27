'use client'

import type { ReactNode } from 'react'
import { useSession } from '@/contexts/SessionContext'
import { shortUsdc } from '@/lib/config'
import type { Part, Track } from '@/lib/types'
import { byLine, CircuitPicture, Heading, MakeCard, PartPicture, powerText } from './pieces'

export type MarketTab = 'parts' | 'circuits'

interface MarketProps {
  tab: MarketTab
  parts: Part[]
  circuits: Track[]
  wide: boolean
  selectedId: number | null
  details: ReactNode
  onTab: (tab: MarketTab) => void
  onPart: (typeId: number) => void
  onCircuit: (trackId: number) => void
  onMake: () => void
  onShop: () => void
}

export function Market({ tab, parts, circuits, wide, selectedId, details, onTab, onPart, onCircuit, onMake, onShop }: MarketProps) {
  const { me } = useSession()
  const mine = parts.filter((part) => !part.platform && part.creator === me?.address).length + circuits.filter((circuit) => !circuit.platform && circuit.holder === me?.address).length
  const isParts = tab === 'parts'
  const make = <MakeCard title={isParts ? 'Make your own part' : 'Build your own circuit'} text={isParts ? 'Keep 85% of every sale' : 'Keep half the rent and tickets'} onClick={onMake} />
  const cards = isParts
    ? parts.map((part) => <PartCard key={part.typeId} part={part} wide={wide} isSelected={wide && part.typeId === selectedId} onOpen={() => onPart(part.typeId)} />)
    : circuits.map((circuit) => <CircuitCard key={circuit.slug} circuit={circuit} wide={wide} isSelected={wide && circuit.id === selectedId} onOpen={() => onCircuit(circuit.id!)} />)
  const shopButton = <button type="button" className="dw-btn" onClick={onShop} style={{ height: 44, flex: 'none', padding: '0 14px', background: '#fff', color: '#1E1446', border: '3px solid #000', borderRadius: 14, boxShadow: '0 4px 0 #000', fontSize: 14, fontWeight: 900, whiteSpace: 'nowrap' }}>My shop{mine > 0 && ` · ${mine}`}</button>

  if (wide) {
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) clamp(320px, 30%, 400px)' }}>
        <div style={{ minHeight: 0, overflow: 'auto', padding: 28, boxSizing: 'border-box', background: '#120B2E', display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18 }}>
            <div style={{ flex: 1 }}><Heading size={52}>Market</Heading></div>
            {shopButton}
            <div style={{ width: 300 }}><Tabs tab={tab} onTab={onTab} /></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${isParts ? 230 : 320}px, 1fr))`, gap: 18 }}>{cards}</div>
        </div>
        <aside aria-label="Details" style={{ minHeight: 0, overflow: 'auto', boxSizing: 'border-box', padding: 28, background: '#836EF9', color: '#1E1446', borderLeft: '4px solid #000', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {details}
          <div style={{ flex: 1 }} />
          {make}
        </aside>
      </div>
    )
  }

  return (
    <div className="anim-enter" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 'none', padding: '16px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><Heading size={38}>Market</Heading>{shopButton}</div>
        <Tabs tab={tab} onTab={onTab} />
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '14px 16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {make}
        {cards}
      </div>
    </div>
  )
}

function Tabs({ tab, onTab }: { tab: MarketTab; onTab: (tab: MarketTab) => void }) {
  return (
    <div role="tablist" aria-label="Market sections" style={{ display: 'flex', gap: 4, padding: 4, background: '#1E1446', borderRadius: 999 }}>
      {([['parts', 'Parts'], ['circuits', 'Circuits']] as const).map(([id, label]) => (
        <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => onTab(id)} style={{ flex: 1, height: 44, border: 'none', borderRadius: 999, background: tab === id ? '#FFC93C' : 'transparent', color: tab === id ? '#1E1446' : '#fff', fontSize: 16, fontWeight: 900, cursor: 'pointer' }}>{label}</button>
      ))}
    </div>
  )
}

function CardButton({ children, isSelected, isRow, onOpen }: { children: ReactNode; isSelected: boolean; isRow?: boolean; onOpen: () => void }) {
  return (
    <button type="button" className="dw-btn" aria-pressed={isSelected || undefined} onClick={onOpen} style={{ flex: 'none', boxSizing: 'border-box', width: '100%', padding: 10, background: '#fff', color: '#1E1446', border: `4px solid ${isSelected ? '#FFC93C' : '#000'}`, borderRadius: 20, boxShadow: '0 5px 0 #000', display: 'flex', flexDirection: isRow ? 'row' : 'column', alignItems: isRow ? 'center' : 'stretch', gap: isRow ? 12 : 8, textAlign: 'left', fontSize: 13, fontWeight: 700 }}>{children}</button>
  )
}

const Tag = ({ children, isQuiet }: { children: ReactNode; isQuiet?: boolean }) => (
  <span style={{ flex: 'none', padding: '7px 10px', border: '3px solid #000', borderRadius: 12, background: isQuiet ? '#E6E0FF' : '#FFC93C', fontSize: 15, fontWeight: 900 }}>{children}</span>
)

const CardName = ({ children }: { children: ReactNode }) => <span style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 21, lineHeight: 1.1, overflowWrap: 'anywhere' }}>{children}</span>

function PartCard({ part, wide, isSelected, onOpen }: { part: Part; wide: boolean; isSelected: boolean; onOpen: () => void }) {
  const { me } = useSession()
  const isMine = !part.platform && part.creator === me?.address
  const isOwned = !!me?.parts.includes(part.typeId)
  const tag = <Tag isQuiet={isMine || isOwned}>{isMine ? 'Yours' : isOwned ? 'Owned' : `${shortUsdc(part.price)} USDC`}</Tag>

  if (wide) {
    return (
      <CardButton isSelected={isSelected} onOpen={onOpen}>
        <PartPicture art={part} height={128} duckWidth={146} />
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ flex: 1, minWidth: 0 }}><CardName>{part.name}</CardName></span>{tag}</span>
        <span style={{ fontWeight: 900, fontSize: 15 }}>{powerText(part)}</span>
        <span style={{ color: '#5B4AB8', fontSize: 15 }}>{byLine(part.creator, part.platform, me?.address)}</span>
      </CardButton>
    )
  }

  return (
    <CardButton isSelected={isSelected} isRow onOpen={onOpen}>
      <PartPicture art={part} width={88} height={70} duckWidth={74} />
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <CardName>{part.name}</CardName>
        <span style={{ fontWeight: 900 }}>{powerText(part)}</span>
        <span style={{ color: '#5B4AB8' }}>{byLine(part.creator, part.platform, me?.address)}</span>
      </span>
      {tag}
    </CardButton>
  )
}

function CircuitCard({ circuit, wide, isSelected, onOpen }: { circuit: Track; wide: boolean; isSelected: boolean; onOpen: () => void }) {
  const { me } = useSession()

  return (
    <CardButton isSelected={isSelected} onOpen={onOpen}>
      <CircuitPicture circuit={circuit} height={wide ? 190 : 124} />
      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <CardName>{circuit.name}</CardName>
          <span style={{ color: '#5B4AB8' }}>{byLine(circuit.holder, circuit.platform, me?.address)} · {(circuit.lengthM / 1000).toFixed(1)} km, {circuit.laps} {circuit.laps > 1 ? 'laps' : 'lap'}</span>
        </span>
        <Tag>{shortUsdc(circuit.rentPrice)} USDC</Tag>
      </span>
    </CardButton>
  )
}
