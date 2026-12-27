'use client'

import { useEffect, useState } from 'react'
import { checkPart, type NameProblem, type PartCheck, type PartPower } from '@/http/shop/shopApi'

const TYPING_PAUSE_MS = 300
export const NO_POWER: PartPower = { speed: 0, weight: 0, boost: 0 }

export function useShopCheck({ speed, weight, boost }: PartPower, name = ''): { fit: Record<string, number>; nameProblem: NameProblem | null; isChecked: boolean } {
  const question = `${speed}/${weight}/${boost}/${name}`
  const [answer, setAnswer] = useState<(PartCheck & { question: string }) | null>(null)

  useEffect(() => {
    let isCurrent = true
    const save = (check: PartCheck) => isCurrent && setAnswer({ ...check, question })
    const timer = setTimeout(() => {
      checkPart({ speed, weight, boost }, name).then(save).catch((error) => {
        console.warn('[market] check', (error as Error).message)
        save({ nameProblem: null, fit: {} })
      })
    }, TYPING_PAUSE_MS)

    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
  }, [speed, weight, boost, name, question])

  const isChecked = answer?.question === question

  return { fit: answer?.fit ?? {}, nameProblem: isChecked ? answer.nameProblem : null, isChecked }
}
