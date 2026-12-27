'use client'

import { useState } from 'react'
import { useSession } from '@/contexts/SessionContext'
import { BuildCircuit, emptyCircuit, NameCircuit, type CircuitDraft } from '@/components/play/CircuitEditor'
import { publishPart } from '@/http/shop/shopApi'
import { checkCircuit } from '@/lib/circuit'
import { encodeDrawing } from '@/lib/partDrawing'
import { sound } from '@/lib/sound'
import { CircuitButton, CircuitDetails, CircuitPage } from './CircuitPage'
import { DrawPart, emptyPart, type PartDraft } from './DrawPart'
import { Market, type MarketTab } from './Market'
import { MyShop } from './MyShop'
import { NamePrice } from './NamePrice'
import { PartButton, PartDetails, PartPage } from './PartPage'
import type { DuckStyle } from './pieces'
import { SetPower } from './SetPower'

export const MARKET_SCREENS = ['market', 'part', 'circuitPage', 'shop', 'drawPart', 'setPower', 'namePrice', 'build', 'nameCircuit'] as const
export type MarketScreen = (typeof MARKET_SCREENS)[number]
export const isMarketScreen = (screen: string): screen is MarketScreen => MARKET_SCREENS.some((known) => known === screen)

interface MarketScreensProps {
  screen: MarketScreen
  duck: DuckStyle
  busy: boolean
  wide: boolean
  onOpen: (screen: MarketScreen) => void
  onBuy: (typeId: number) => void
  onEquip: (typeId: number | null) => void
  onRent: (trackId: number) => void
}

const UNITS_PER_USDC = 1_000_000
const UNITS_PER_CENT = 10_000

export function MarketScreens({ screen, duck, busy, wide, onOpen, onBuy, onEquip, onRent }: MarketScreensProps) {
  const { parts, tracks, say, refresh, refreshCatalog, publishCircuit } = useSession()
  const [tab, setTab] = useState<MarketTab>('parts')
  const [partId, setPartId] = useState<number | null>(null)
  const [circuitId, setCircuitId] = useState<number | null>(null)
  const [part, setPart] = useState<PartDraft>(emptyPart)
  const [circuit, setCircuit] = useState<CircuitDraft>(emptyCircuit)
  const [isPublishing, setIsPublishing] = useState(false)
  const partsOnSale = parts.filter((candidate) => candidate.status === 'active')
  const circuitsForRent = tracks.filter((track) => track.status === 'active' && track.id !== null)
  const openPart = partsOnSale.find((candidate) => candidate.typeId === partId) ?? partsOnSale[0]
  const openCircuit = circuitsForRent.find((track) => track.id === circuitId) ?? circuitsForRent[0]
  const art = { slot: part.slot, color: part.color, drawing: encodeDrawing(part.slot, part) }
  const changePart = (change: Partial<PartDraft> | ((current: PartDraft) => Partial<PartDraft>)) => setPart((current) => ({ ...current, ...(typeof change === 'function' ? change(current) : change) }))
  const changeCircuit = (change: Partial<CircuitDraft> | ((current: CircuitDraft) => Partial<CircuitDraft>)) => setCircuit((current) => ({ ...current, ...(typeof change === 'function' ? change(current) : change) }))

  const sellPart = async () => {
    setIsPublishing(true)

    try {
      const name = part.name.trim()
      await publishPart({ ...part.power, ...art, name, price: String(part.priceUsdc * UNITS_PER_USDC) })
      sound.play('sparkle')
      await Promise.all([refreshCatalog(), refresh()])
      say(`${name} is live in the Market`)
      setPart(emptyPart())
      onOpen('shop')
    } catch (error) {
      sound.play('error')
      say((error as Error).message, 3000)
    } finally {
      setIsPublishing(false)
    }
  }

  const rentOut = async () => {
    const { segments } = checkCircuit(circuit.dots, true)

    if (!segments) return

    setIsPublishing(true)
    const name = circuit.name.trim()
    const isLive = await publishCircuit({ segments, laps: circuit.laps, name, rent: String(circuit.rentCents * UNITS_PER_CENT), promise: true })
    setIsPublishing(false)

    if (!isLive) return

    say(`${name} is live in the Market`)
    setCircuit(emptyCircuit())
    onOpen('shop')
  }

  if (screen === 'drawPart') return <DrawPart draft={part} onChange={changePart} onNext={() => onOpen('setPower')} />

  if (screen === 'setPower') return <SetPower art={art} power={part.power} onChange={(power) => changePart({ power })} onNext={() => onOpen('namePrice')} />

  if (screen === 'namePrice') return <NamePrice art={art} power={part.power} name={part.name} priceUsdc={part.priceUsdc} busy={isPublishing} onName={(name) => changePart({ name })} onPrice={(priceUsdc) => changePart({ priceUsdc })} onPublish={sellPart} />

  if (screen === 'build') return <BuildCircuit draft={circuit} onChange={changeCircuit} onNext={() => onOpen('nameCircuit')} />

  if (screen === 'nameCircuit') return <NameCircuit draft={circuit} busy={isPublishing} onChange={changeCircuit} onPublish={rentOut} />

  if (screen === 'shop') return <MyShop onNewPart={() => onOpen('drawPart')} onNewCircuit={() => onOpen('build')} />

  if (screen === 'part' && openPart && !wide) return <PartPage part={openPart} duck={duck} busy={busy} onBuy={onBuy} onEquip={onEquip} />

  if (screen === 'circuitPage' && openCircuit && !wide) return <CircuitPage circuit={openCircuit} onRent={onRent} />

  const partDetails = openPart && <><PartDetails part={openPart} duck={duck} busy={busy} onBuy={onBuy} onEquip={onEquip} /><PartButton part={openPart} duck={duck} busy={busy} onBuy={onBuy} onEquip={onEquip} /></>
  const circuitDetails = openCircuit && <><CircuitDetails circuit={openCircuit} onRent={onRent} /><CircuitButton circuit={openCircuit} onRent={onRent} /></>

  return (
    <Market
      tab={tab}
      parts={partsOnSale}
      circuits={circuitsForRent}
      wide={wide}
      selectedId={(tab === 'parts' ? openPart?.typeId : openCircuit?.id) ?? null}
      details={tab === 'parts' ? partDetails : circuitDetails}
      onTab={setTab}
      onPart={(typeId) => { setPartId(typeId); if (!wide) onOpen('part') }}
      onCircuit={(trackId) => { setCircuitId(trackId); if (!wide) onOpen('circuitPage') }}
      onMake={() => onOpen(tab === 'parts' ? 'drawPart' : 'build')}
      onShop={() => onOpen('shop')}
    />
  )
}
