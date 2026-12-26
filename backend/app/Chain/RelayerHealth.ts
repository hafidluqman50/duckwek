import { formatEther } from 'viem'
import { env } from '@config/env'
import { operator, publicClient } from './Contracts'

const CHECK_INTERVAL_MS = 60_000

let lastBalance: bigint | null = null
let timer: NodeJS.Timeout | null = null

export const canOpenRooms = (): boolean => lastBalance === null || lastBalance >= env.relayerStopBalance

export async function checkRelayerBalance(): Promise<void> {
  try {
    lastBalance = await publicClient.getBalance({ address: operator.address })

    if (lastBalance < env.relayerWarnBalance) console.error(`[relayer] low balance: ${formatEther(lastBalance)} MON left on ${operator.address}`)
  } catch (error) {
    console.error('[relayer] balance check failed:', (error as any)?.shortMessage || (error as Error).name)
  }
}

export async function startRelayerHealth(): Promise<void> {
  await checkRelayerBalance()

  timer = setInterval(checkRelayerBalance, CHECK_INTERVAL_MS)
  timer.unref()
}
