export const MIN_RENT_CENTS = 10
export const MAX_RENT_CENTS = 10_000
const ONE_USDC = 100

export function stepRent(cents: number, direction: 1 | -1): number {
  const isSmallStep = direction === 1 ? cents < ONE_USDC : cents <= ONE_USDC

  return Math.max(MIN_RENT_CENTS, Math.min(MAX_RENT_CENTS, cents + direction * (isSmallStep ? 10 : 50)))
}
