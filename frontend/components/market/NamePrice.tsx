'use client'

import { Button } from '@/components/ui/kit'
import type { PartPower } from '@/http/shop/shopApi'
import { decodeDrawing, drawingPoints, SLOTS } from '@/lib/partDrawing'
import { signedNumber } from '@/lib/types'
import type { PartArt } from '@/components/duck/DuckSvg'
import { nameError, NameField, Page, Panel, POWER_NAMES, powerText, StepButton, StepValue } from './pieces'
import { useShopCheck } from './useShopCheck'

const MIN_PRICE = 1
const MAX_PRICE = 100
const CREATOR_SHARE = 0.85
const RAYS = 'M400 300L1400 300L1385 474ZM400 300L1340 642L1266 800ZM400 300L1166 943L1043 1066ZM400 300L900 1166L742 1240ZM400 300L574 1285L400 1300ZM400 300L226 1285L58 1240ZM400 300L-100 1166L-243 1066ZM400 300L-366 943L-466 800ZM400 300L-540 642L-585 474ZM400 300L-600 300L-585 126ZM400 300L-540 -42L-466 -200ZM400 300L-366 -343L-243 -466ZM400 300L-100 -566L58 -640ZM400 300L226 -685L400 -700ZM400 300L574 -685L742 -640ZM400 300L900 -566L1043 -466ZM400 300L1166 -343L1266 -200ZM400 300L1340 -42L1385 126Z'
const POWER_COLORS = { speed: '#FFC93C', weight: '#C9B8FF', boost: '#F25F5C' }

interface NamePriceProps {
  art: PartArt
  power: PartPower
  name: string
  priceUsdc: number
  busy: boolean
  onName: (name: string) => void
  onPrice: (priceUsdc: number) => void
  onPublish: () => void
}

export function NamePrice({ art, power, name, priceUsdc, busy, onName, onPrice, onPublish }: NamePriceProps) {
  const trimmed = name.trim()
  const { nameProblem, isChecked } = useShopCheck(power, trimmed)
  const error = nameError(trimmed, nameProblem)

  return (
    <Page title="Name and price" footer={<Button fontSize={18} disabled={busy || !trimmed || !!error || !isChecked} onClick={onPublish}>{busy ? 'Putting it on sale…' : 'Put it on sale'}</Button>}>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 14 }}>
        <LicencePicture art={art} power={power} name={trimmed || 'Your part'} />
        <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.4 }}>
          Buyers get this picture as their licence.
          <div style={{ marginTop: 18, fontWeight: 900 }}>{powerText(power)}</div>
        </div>
      </div>
      <NameField label="Part name" value={name} error={error} onChange={onName} />
      <Panel row>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 900, fontSize: 16 }}>Price</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#C9B8FF' }}>1 to 100 USDC</div>
        </div>
        <StepButton label="Lower price" sign="−" disabled={priceUsdc <= MIN_PRICE} onClick={() => onPrice(priceUsdc - 1)} />
        <StepValue>{priceUsdc}</StepValue>
        <StepButton label="Raise price" sign="+" disabled={priceUsdc >= MAX_PRICE} onClick={() => onPrice(priceUsdc + 1)} />
      </Panel>
      <Panel>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700 }}><span>You get per sale</span><span style={{ fontWeight: 900, color: '#B8F35A' }}>{(priceUsdc * CREATOR_SHARE).toFixed(2)} USDC</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700, color: '#C9B8FF' }}><span>DuckWek</span><span>{(priceUsdc * (1 - CREATOR_SHARE)).toFixed(2)} USDC</span></div>
      </Panel>
      <div style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.45 }}>After it goes live, the name, drawing, power and price cannot change. You can stop selling it at any time.</div>
    </Page>
  )
}

function LicencePicture({ art, power, name }: { art: PartArt; power: PartPower; name: string }) {
  const { background, label, viewBox } = SLOTS[art.slot]
  const drawing = decodeDrawing(art.slot, art.drawing ?? '')
  const points = drawing && drawingPoints(art.slot, drawing)

  return (
    <svg viewBox="0 0 800 800" role="img" aria-label="The picture buyers get" style={{ flex: 'none', width: 196, height: 196, borderRadius: 20, display: 'block' }}>
      <rect width="800" height="800" fill="#1E1446" />
      <path d={RAYS} fill="#2A1D5E" />
      <rect x="28" y="28" width="744" height="744" rx="48" fill="none" stroke="#000" strokeWidth="22" />
      <rect x="28" y="28" width="744" height="744" rx="48" fill="none" stroke={background} strokeWidth="10" />
      <rect x="64" y="60" width="150" height="54" rx="27" fill={background} stroke="#000" strokeWidth="5" />
      <text x="139" y="88" textAnchor="middle" dominantBaseline="central" fontSize="26" fontWeight="900" fill="#1E1446">{label.toUpperCase()}</text>
      {drawing && points && (
        <svg x="190" y="150" width="420" height="300" viewBox={viewBox.join(' ')} overflow="visible">
          <polygon points={points.shape} fill={art.color} stroke="#000" strokeWidth="3" strokeLinejoin="round" />
          {points.detail && <polygon points={points.detail} fill={drawing.detailColor} stroke="#000" strokeWidth="1.6" strokeLinejoin="round" />}
        </svg>
      )}
      <text x="64" y="572" fontFamily="var(--font-display)" fontSize={name.length <= 14 ? 66 : Math.max(36, Math.floor(924 / name.length))} fill="#fff" stroke="#000" strokeWidth="8" paintOrder="stroke fill" strokeLinejoin="round">{name}</text>
      <rect x="64" y="598" width="672" height="138" rx="26" fill="#fff" stroke="#000" strokeWidth="5" />
      {POWER_NAMES.map((stat, index) => (
        <g key={stat} transform={`translate(0 ${610 + index * 38})`}>
          <text x="84" y="25" fontSize="22" fontWeight="900" fill="#1E1446" style={{ textTransform: 'capitalize' }}>{stat}</text>
          <rect x="206" y="4" width="450" height="26" rx="13" fill="#EEE8FF" stroke="#000" strokeWidth="4" />
          <rect x="210" y="8" width={(442 * Math.max(6, 50 + 25 * power[stat])) / 100} height="18" rx="9" fill={POWER_COLORS[stat]} />
          <text x="718" y="25" textAnchor="end" fontSize="22" fontWeight="700" fill="#1E1446">{signedNumber(power[stat])}</text>
        </g>
      ))}
    </svg>
  )
}
