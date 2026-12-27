'use client'

import type { ReactNode } from 'react'
import { DuckSvg, type PartArt } from '@/components/duck/DuckSvg'
import type { NameProblem } from '@/http/shop/shopApi'
import { boundsOf, fitBounds, type Dot } from '@/lib/circuit'
import { shortenAddress } from '@/lib/config'
import { SLOTS } from '@/lib/partDrawing'
import { buildTrackGeometry } from '@/lib/track'
import { signedNumber, type Duck } from '@/lib/types'

export type DuckStyle = Pick<Duck, 'name' | 'template' | 'bodyColor' | 'billColor' | 'cosmetics' | 'equippedPartTypeId'>

const PLAIN_DUCK = { template: 'balanced', bodyColor: '#FFC93C', billColor: '#FF9F1C' } as const
const FIT_LABELS: Record<number, { label: string; color: string }> = { 1: { label: 'Weak', color: '#FF9B98' }, 2: { label: 'Good', color: '#FFC93C' }, 3: { label: 'Strong', color: '#B8F35A' } }
const ROAD_WIDTH = 69

export const POWER_NAMES = ['speed', 'weight', 'boost'] as const
export const OFF_COLOR = '#A99BF5'
export const byLine = (address: string | null | undefined, isPlatform: boolean, me: string | undefined) => (isPlatform ? 'by DuckWek' : address && address === me ? 'by you' : `by ${shortenAddress(address)}`)
export const powerText = (part: { speed: number; weight: number; boost: number }) => {
  const changes = POWER_NAMES.filter((stat) => part[stat] !== 0).sort((left, right) => part[right] - part[left])

  return changes.map((stat) => `${signedNumber(part[stat])}\u00a0${stat}`).join(', ') || 'No power yet'
}

export function Page({ title, children, footer }: { title?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="anim-enter" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {title && <Heading>{title}</Heading>}
        {children}
      </div>
      {footer && <div style={{ flex: 'none', padding: '10px 16px 20px', display: 'flex', flexDirection: 'column' }}>{footer}</div>}
    </div>
  )
}

export const Heading = ({ children, size = 32 }: { children: ReactNode; size?: number }) => (
  <h1 className="stroke-sm" style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: size, lineHeight: 1.05, color: '#fff', overflowWrap: 'anywhere' }}>{children}</h1>
)

export const Panel = ({ children, row }: { children: ReactNode; row?: boolean }) => (
  <div style={{ flex: 'none', background: '#1E1446', color: '#fff', borderRadius: 18, padding: '12px 14px', display: 'flex', flexDirection: row ? 'row' : 'column', alignItems: row ? 'center' : undefined, gap: 10 }}>{children}</div>
)

export const Sticker = ({ children }: { children: ReactNode }) => (
  <div style={{ flex: 'none', boxSizing: 'border-box', background: '#fff', color: '#1E1446', border: '4px solid #000', borderRadius: 20, boxShadow: '0 5px 0 #000', padding: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>{children}</div>
)

export function StepButton({ label, sign, onClick, disabled, light }: { label: string; sign: '+' | '−'; onClick: () => void; disabled?: boolean; light?: boolean }) {
  return <button type="button" className="dw-btn" aria-label={label} onClick={onClick} disabled={disabled} style={{ flex: 'none', width: 44, height: 44, padding: 0, background: disabled ? '#4A3C94' : light ? '#fff' : '#FFC93C', color: '#1E1446', border: '3px solid #000', borderRadius: 12, fontSize: 22, fontWeight: 900 }}>{sign}</button>
}

export const StepValue = ({ children, width = 52 }: { children: ReactNode; width?: number }) => (
  <span aria-live="polite" style={{ minWidth: width, textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 22 }}>{children}</span>
)

export function ToolButton({ children, onClick, disabled, pressed }: { children: ReactNode; onClick: () => void; disabled?: boolean; pressed?: boolean }) {
  return <button type="button" className="dw-btn" onClick={onClick} disabled={disabled} aria-pressed={pressed} style={{ flex: 1, minHeight: 46, padding: '0 4px', background: pressed ? '#FFC93C' : disabled ? OFF_COLOR : '#fff', color: '#1E1446', border: '3px solid #000', borderRadius: 13, fontSize: 15, fontWeight: 900, opacity: 1 }}>{children}</button>
}

export function NameField({ label, value, error, onChange }: { label: string; value: string; error: string | null; onChange: (name: string) => void }) {
  return (
    <>
      <label style={{ flex: 'none', display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 900, fontSize: 15 }}>
        {label}
        <input type="text" value={value} maxLength={32} autoComplete="off" onChange={(event) => onChange(event.target.value)} style={{ height: 54, boxSizing: 'border-box', width: '100%', padding: '0 14px', background: '#fff', color: '#1E1446', border: '4px solid #000', borderRadius: 14, fontSize: 18, fontWeight: 700 }} />
      </label>
      {error && <div role="status" style={{ flex: 'none', background: '#C93B38', color: '#fff', border: '3px solid #000', borderRadius: 12, padding: '9px 12px', fontWeight: 700, fontSize: 14 }}>{error}</div>}
    </>
  )
}

export function MakeCard({ title, text, onClick }: { title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" className="dw-btn" onClick={onClick} style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: '#1E1446', color: '#fff', border: '4px dashed #FFC93C', borderRadius: 20, textAlign: 'left' }}>
      <span style={{ flex: 1, fontSize: 14, fontWeight: 700 }}>
        <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 20, lineHeight: 1.15, color: '#FFC93C' }}>{title}</span>
        {text}
      </span>
      <span aria-hidden style={{ flex: 'none', width: 40, height: 40, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFC93C', color: '#1E1446', border: '3px solid #000', borderRadius: 12, fontSize: 24, fontWeight: 900 }}>+</span>
    </button>
  )
}

export function PartPicture({ art, duck, width, height, duckWidth, radius = 12, framed, caption }: { art: PartArt; duck?: DuckStyle; width?: number | string; height: number; duckWidth: number; radius?: number; framed?: boolean; caption?: string }) {
  const look = duck ?? PLAIN_DUCK

  return (
    <span style={{ flex: 'none', boxSizing: 'border-box', width: width ?? '100%', height, background: SLOTS[art.slot].background, color: '#1E1446', border: framed ? '4px solid #000' : undefined, borderRadius: radius, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden' }}>
      <DuckSvg template={look.template} bodyColor={look.bodyColor} billColor={look.billColor} cosmetics={duck?.cosmetics} part={art} width={duckWidth} />
      {caption && <span style={{ fontWeight: 900, fontSize: 13 }}>{caption}</span>}
    </span>
  )
}

export function CircuitPicture({ circuit, height, width, radius = 12, framed, withDuck }: { circuit: { path: number[][]; closed: boolean }; height: number; width?: number; radius?: number; framed?: boolean; withDuck?: boolean }) {
  const { d } = buildTrackGeometry(circuit.path, circuit.closed, 1)
  const viewBox = fitBounds(boundsOf(circuit.path as Dot[]), 350, 200, 26)
  const roadWidth = width ? ROAD_WIDTH * 1.6 : ROAD_WIDTH

  return (
    <svg viewBox={viewBox.join(' ')} aria-hidden style={{ flex: 'none', width: width ?? '100%', height, boxSizing: 'border-box', background: '#1E1446', border: framed ? '4px solid #000' : undefined, borderRadius: radius, display: 'block' }}>
      <path d={d} fill="none" stroke="#000" strokeWidth={roadWidth * 1.3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#836EF9" strokeWidth={roadWidth} strokeLinecap="round" strokeLinejoin="round" />
      {withDuck && (
        <g>
          <g transform={`scale(${roadWidth / 72}) translate(-60 -58)`} stroke="#000" strokeWidth="8" strokeLinejoin="round">
            <polygon points="10,60 30,40 70,38 100,50 95,75 60,88 25,84" fill="#FFC93C" />
            <polygon points="70,40 72,18 88,8 102,16 104,36 92,46" fill="#FFC93C" />
            <polygon points="102,20 119,27 102,34" fill="#FF9F1C" strokeWidth="6" />
          </g>
          <animateMotion dur="7s" repeatCount="indefinite" path={d} />
        </g>
      )}
    </svg>
  )
}

export function FitList({ fit, tracks }: { fit: Record<string, number>; tracks: { slug: string; name: string }[] }) {
  const rows = tracks.filter((track) => fit[track.slug]).sort((left, right) => fit[right.slug] - fit[left.slug])

  if (!rows.length) return null

  return (
    <Panel>
      <div style={{ color: '#C9B8FF', fontSize: 14, fontWeight: 700 }}>How it does on each circuit</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 190, overflow: 'auto' }}>
        {rows.map((track) => (
          <div key={track.slug} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 15, fontWeight: 700 }}>
            <span style={{ overflowWrap: 'anywhere' }}>{track.name}</span>
            <span style={{ fontWeight: 900, color: FIT_LABELS[fit[track.slug]].color }}>{FIT_LABELS[fit[track.slug]].label}</span>
          </div>
        ))}
      </div>
      <div style={{ color: '#C9B8FF', fontSize: 13, fontWeight: 500 }}>Based on the race rules.</div>
    </Panel>
  )
}

const NAME_PROBLEM_TEXT: Record<NameProblem, string> = {
  reserved: 'That name belongs to a real circuit, series or person. Pick your own.',
  taken: 'That name is already in the Market. Pick another one.',
}

export function nameError(name: string, problem: NameProblem | null): string | null {
  if (/[^\x20-\x7e]|[<>&"'\\]/.test(name)) return 'Use plain letters and numbers, without < > & " \' \\'

  if (name.trim() && !/[A-Za-z0-9]/.test(name)) return 'Use at least one letter or number.'

  return problem && NAME_PROBLEM_TEXT[problem]
}
