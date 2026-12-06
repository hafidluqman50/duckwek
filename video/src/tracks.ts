type Pt = [number, number]

const bez3 = (a: Pt, b: Pt, c: Pt, d: Pt, t: number): Pt => {
  const u = 1 - t
  return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]
}
const bez2 = (a: Pt, b: Pt, c: Pt, t: number): Pt => {
  const u = 1 - t
  return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]
}

export interface Track { name: string; d: string; viewBox: [number, number, number, number]; pts: Pt[]; cum: number[]; len: number; closed: boolean; laps: number }

function build(name: string, d: string, viewBox: Track['viewBox'], pts: Pt[], closed: boolean, laps: number): Track {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  return { name, d, viewBox, pts, cum, len: cum[cum.length - 1], closed, laps }
}

/** Position and heading at fraction f (0..1) along the track. */
export function at(track: Track, f: number): { x: number; y: number; angle: number } {
  const target = Math.max(0, Math.min(1, f)) * track.len
  let lo = 0
  let hi = track.cum.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (track.cum[mid] < target) lo = mid
    else hi = mid
  }
  const seg = track.cum[hi] - track.cum[lo] || 1
  const k = (target - track.cum[lo]) / seg
  const [x0, y0] = track.pts[lo]
  const [x1, y1] = track.pts[hi]
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, angle: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI }
}

// Kali Code Sprint: backend/app/Engine/TrackGeometry.ts (point to point, 1 lap).
const KALI: Pt[][] = [
  [[60, 930], [300, 1000], [520, 640], [860, 720]],
  [[860, 720], [1200, 800], [1380, 1000], [1600, 760]],
  [[1600, 760], [1820, 520], [1700, 300], [1340, 260]],
  [[1340, 260], [980, 220], [760, 340], [640, 140]],
]
const kaliPts: Pt[] = []
KALI.forEach((s, si) => {
  for (let k = si ? 1 : 0; k <= 40; k++) kaliPts.push(bez3(s[0], s[1], s[2], s[3], k / 40))
})
export const kali = build('Kali Code Sprint', 'M60 930 C300 1000 520 640 860 720 C1200 800 1380 1000 1600 760 C1820 520 1700 300 1340 260 C980 220 760 340 640 140', [0, 0, 1920, 1080], kaliPts, false, 1)

// Merapi Ring: original segment layout (docs/design/v1.1/nft-circuit.dc.html), closed loop.
type Seg = ['L', Pt] | ['Q', Pt, Pt]
const MERAPI_START: Pt = [260, 560]
const MERAPI: Seg[] = [
  ['L', [650, 560]], ['Q', [820, 560], [820, 430]], ['L', [820, 380]], ['Q', [820, 300], [740, 300]], ['L', [620, 300]],
  ['Q', [560, 300], [560, 240]], ['L', [560, 190]], ['Q', [560, 120], [490, 120]], ['L', [270, 120]], ['Q', [130, 120], [130, 260]],
  ['L', [130, 420]], ['Q', [130, 560], [260, 560]],
]
const merapiPts: Pt[] = [MERAPI_START]
let cur = MERAPI_START
for (const s of MERAPI) {
  if (s[0] === 'L') {
    for (let k = 1; k <= 20; k++) merapiPts.push([cur[0] + (s[1][0] - cur[0]) * (k / 20), cur[1] + (s[1][1] - cur[1]) * (k / 20)])
    cur = s[1]
  } else {
    for (let k = 1; k <= 20; k++) merapiPts.push(bez2(cur, s[1], s[2], k / 20))
    cur = s[2]
  }
}
export const merapi = build('Merapi Ring', 'M260 560 L650 560 Q820 560 820 430 L820 380 Q820 300 740 300 L620 300 Q560 300 560 240 L560 190 Q560 120 490 120 L270 120 Q130 120 130 260 L130 420 Q130 560 260 560 Z', [80, 80, 800, 540], merapiPts, true, 2)
