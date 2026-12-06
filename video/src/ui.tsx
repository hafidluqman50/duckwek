import React from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { C, DISPLAY, MONO, SANS } from './theme'

export const usePortrait = () => {
  const { width, height } = useVideoConfig()
  return height > width
}

export const pop = (frame: number, fps: number, at: number, damping = 11) => spring({ frame: frame - at, fps, config: { damping, stiffness: 170, mass: 0.7 } })
export const fade = (frame: number, a: number, b: number) => interpolate(frame, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
export const ease = (frame: number, a: number, b: number, from: number, to: number) =>
  interpolate(frame, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (t) => 1 - Math.pow(1 - t, 3) })

export function Bg({ color = C.night, dots = false, children }: { color?: string; dots?: boolean; children?: React.ReactNode }) {
  return (
    <AbsoluteFill style={{ background: color, fontFamily: SANS, color: C.white, overflow: 'hidden' }}>
      {dots && <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(0,0,0,.35) 2px, transparent 2.6px)', backgroundSize: '34px 34px' }} />}
      {children}
    </AbsoluteFill>
  )
}

export function Stroke({ children, size, color = C.white, stroke, shadow, style }: { children: React.ReactNode; size: number; color?: string; stroke?: number; shadow?: string; style?: React.CSSProperties }) {
  const sw = stroke ?? Math.max(4, Math.round(size / 11))
  return (
    <div style={{ fontFamily: DISPLAY, fontSize: size, lineHeight: 0.95, color, WebkitTextStroke: `${sw}px #000`, paintOrder: 'stroke fill', textShadow: shadow, ...style }}>{children}</div>
  )
}

export function Pill({ children, bg = C.white, fg = C.ink, size = 26, style }: { children: React.ReactNode; bg?: string; fg?: string; size?: number; style?: React.CSSProperties }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: `${size * 0.25}px ${size * 0.7}px`, background: bg, color: fg, border: `${Math.max(3, size / 7)}px solid #000`, borderRadius: 999, fontWeight: 900, fontSize: size, whiteSpace: 'nowrap', ...style }}>{children}</span>
  )
}

export function Btn({ children, bg = C.duck, fg = C.ink, h = 96, size = 36, shadow = '#000', pressed = 0, style }: { children: React.ReactNode; bg?: string; fg?: string; h?: number; size?: number; shadow?: string; pressed?: number; style?: React.CSSProperties }) {
  const off = 9 - pressed * 7
  return (
    <div style={{ height: h, padding: `0 ${h * 0.45}px`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: bg, color: fg, border: '6px solid #000', borderRadius: 999, boxShadow: `0 ${off}px 0 ${shadow}`, transform: `translateY(${pressed * 7}px)`, fontWeight: 900, fontSize: size, whiteSpace: 'nowrap', ...style }}>{children}</div>
  )
}

export function Checker({ cell = 22, style }: { cell?: number; style?: React.CSSProperties }) {
  return <div style={{ background: `repeating-conic-gradient(#ffffff 0 25%, #1E1446 0 50%) 0 0 / ${cell * 2}px ${cell * 2}px`, ...style }} />
}

export function Logo({ size = 120 }: { size?: number }) {
  return <Stroke size={size} color={C.duck}>DUCKWEK</Stroke>
}

// Persistent label required by plan 0019 DoD 6.
export function AnimLabel() {
  const portrait = usePortrait()
  return (
    <div style={{ position: 'absolute', left: portrait ? 36 : undefined, right: portrait ? undefined : 40, top: portrait ? 40 : 32, zIndex: 50, padding: '8px 18px', background: 'rgba(18,11,46,.82)', color: C.lilac, border: '3px solid #000', borderRadius: 999, fontSize: portrait ? 26 : 24, fontWeight: 900, letterSpacing: 2 }}>GAMEPLAY ANIMATION</div>
  )
}

export function Caption({ text, at, until, bottom }: { text: string; at: number; until: number; bottom?: number }) {
  const frame = useCurrentFrame()
  const portrait = usePortrait()
  if (frame < at || frame > until) return null
  const o = Math.min(fade(frame, at, at + 8), 1 - fade(frame, until - 8, until))
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: bottom ?? (portrait ? 150 : 70), display: 'flex', justifyContent: 'center', opacity: o, zIndex: 60, transform: `translateY(${(1 - o) * 20}px)` }}>
      <div style={{ maxWidth: portrait ? 940 : 1500, padding: portrait ? '18px 30px' : '14px 30px', background: C.white, color: C.ink, border: '5px solid #000', borderRadius: 26, boxShadow: '0 8px 0 #000', fontSize: portrait ? 50 : 46, fontWeight: 900, textAlign: 'center', lineHeight: 1.15 }}>{text}</div>
    </div>
  )
}

export const mono = (size: number, color = C.lilac): React.CSSProperties => ({ fontFamily: MONO, fontWeight: 700, fontSize: size, color })
