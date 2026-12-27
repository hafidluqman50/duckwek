'use client'

import type { PartArt } from '@/components/duck/DuckSvg'
import { useSession } from '@/contexts/SessionContext'
import { Button } from '@/components/ui/kit'
import type { PartPower } from '@/http/shop/shopApi'
import { signedNumber } from '@/lib/types'
import { FitList, Page, Panel, PartPicture, POWER_NAMES, StepButton, StepValue } from './pieces'
import { useShopCheck } from './useShopCheck'

const MAX_STAT = 2

export function SetPower({ art, power, onChange, onNext }: { art: PartArt; power: PartPower; onChange: (power: PartPower) => void; onNext: () => void }) {
  const { tracks } = useSession()
  const { fit } = useShopCheck(power)
  const left = -(power.speed + power.weight + power.boost)

  return (
    <Page title="Set the power" footer={<Button fontSize={18} onClick={onNext}>Next</Button>}>
      <PartPicture art={art} height={150} duckWidth={166} radius={24} framed />
      <Panel>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 15 }}>
          <span>Power</span>
          <span style={{ color: left > 0 ? '#B8F35A' : '#C9B8FF' }}>{left > 0 ? `${left} left` : 'Lower one to raise another'}</span>
        </div>
        {POWER_NAMES.map((stat) => (
          <div key={stat} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ flex: 1, fontSize: 16, fontWeight: 900, textTransform: 'capitalize' }}>{stat}</span>
            <StepButton label={`Less ${stat}`} sign="−" light disabled={power[stat] <= -MAX_STAT} onClick={() => onChange({ ...power, [stat]: power[stat] - 1 })} />
            <StepValue width={36}>{signedNumber(power[stat])}</StepValue>
            <StepButton label={`More ${stat}`} sign="+" disabled={power[stat] >= MAX_STAT || left <= 0} onClick={() => onChange({ ...power, [stat]: power[stat] + 1 })} />
          </div>
        ))}
      </Panel>
      <FitList fit={fit} tracks={tracks} />
    </Page>
  )
}
