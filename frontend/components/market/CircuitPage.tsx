'use client'

import { useSession } from '@/contexts/SessionContext'
import { Button } from '@/components/ui/kit'
import { shortUsdc } from '@/lib/config'
import type { Part, Track } from '@/lib/types'
import { byLine, CircuitPicture, Heading, Page, Panel } from './pieces'

const SECONDS_PER_TICK = 0.3
const MAX_NAMED_PARTS = 3

interface CircuitProps {
  circuit: Track
  onRent: (trackId: number) => void
}

export function CircuitPage(props: CircuitProps) {
  return <Page footer={<CircuitButton {...props} />}><CircuitDetails {...props} /></Page>
}

const partsThatFit = (parts: Part[], slug: string, level: number) => parts.filter((part) => part.status === 'active' && part.fit[slug] === level).slice(0, MAX_NAMED_PARTS).map((part) => part.name)

export function CircuitDetails({ circuit }: CircuitProps) {
  const { me, parts } = useSession()
  const strong = partsThatFit(parts, circuit.slug, 3)
  const good = partsThatFit(parts, circuit.slug, 2)
  const straights = Math.round(circuit.profile.speed * 100)
  const facts = [
    [`${(circuit.lengthM / 1000).toFixed(1)} km`, 'lap'],
    [String(circuit.laps), circuit.laps > 1 ? 'laps' : 'lap'],
    [`~${Math.round(circuit.profile.lapTicks * circuit.laps * SECONDS_PER_TICK)} s`, 'race'],
  ]

  return (
    <>
      <CircuitPicture circuit={circuit} height={250} radius={24} framed withDuck={circuit.closed} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Heading size={34}>{circuit.name}</Heading>
        <div style={{ fontWeight: 700, fontSize: 15 }}>{byLine(circuit.holder, circuit.platform, me?.address)}</div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {facts.map(([value, label], index) => (
          <div key={index} style={{ flex: 1, background: '#1E1446', color: '#C9B8FF', borderRadius: 16, padding: '10px 12px', fontSize: 14, fontWeight: 700 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 22, color: '#fff' }}>{value}</div>
            {label}
          </div>
        ))}
      </div>
      <Panel>
        <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.4 }}>
          <div style={{ fontWeight: 900, color: '#FFC93C' }}>{straights}% straights, {100 - straights}% corners</div>
          {strong.length > 0 && <div>Strong here: {strong.join(', ')}</div>}
          {strong.length === 0 && good.length > 0 && <div>Good here: {good.join(', ')}</div>}
        </div>
      </Panel>
    </>
  )
}

export function CircuitButton({ circuit, onRent }: CircuitProps) {
  return <Button fontSize={18} onClick={() => onRent(circuit.id!)}>Rent for {shortUsdc(circuit.rentPrice)} USDC</Button>
}
