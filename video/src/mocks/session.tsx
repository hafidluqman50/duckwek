// Scripted stand-in for frontend/contexts/SessionContext.tsx (plan 0019 v1.5). Same shape, state chosen by frame.
import React from 'react'
import { useCurrentFrame } from 'remotion'
import { useScenario } from './scenario'
import { T, ME, meSigned, mePaid, meHatched, meDone } from '../real/script'

export interface Sheet { title: string; rows: { label: string; value: string }[]; status: 'review' | 'pending' | 'done'; pendingLabel: string; doneLabel: string; tx?: string | null; walletLabel: string }

const noop = () => {}
const asyncNoop = async () => null as any
export const PARTS = [
  { typeId: 0, name: 'Layangan Wings', slot: 'wings', speed: 2, weight: 0, boost: -1, color: '#FFFFFF', stats: { speed: 2, weight: 0, boost: -1 }, creator: '0x', price: '1000000', platform: true, status: 'active', fit: { 'kali-code-sprint': 2, 'merapi-ring': 3 } },
  { typeId: 1, name: 'Turbo Tail', slot: 'tail', speed: 1, weight: 1, boost: 0, color: '#FF9F1C', stats: { speed: 1, weight: 1, boost: 0 }, creator: '0x', price: '1000000', platform: true, status: 'active', fit: { 'kali-code-sprint': 2, 'merapi-ring': 2 } },
  { typeId: 2, name: 'Iron Bill', slot: 'bill', speed: -1, weight: 1, boost: 2, color: '#9AA3B8', stats: { speed: -1, weight: 1, boost: 2 }, creator: '0x', price: '1000000', platform: true, status: 'active', fit: { 'kali-code-sprint': 3, 'merapi-ring': 1 } },
]

// The sign-in sheet copy is SessionContext's own (sheetContent for "Sign in to DuckWek").
const signInSheet = (status: Sheet['status']): Sheet => ({ title: 'Sign in to DuckWek', rows: [{ label: 'Signature', value: 'One signature, valid 24 h' }, { label: 'Spending limit', value: 'Up to 5.00 USDC · DuckWek only' }, { label: 'Network fee', value: '0 · sponsored' }], status, pendingLabel: 'Signing you in…', doneLabel: 'Signed in', walletLabel: 'Wallet' })

export function useSession() {
  const scenario = useScenario()
  if (scenario) return scenario.useSession()
  return gameplaySession()
}

function gameplaySession() {
  const f = useCurrentFrame()
  const signedIn = f >= T.signed
  const me = !signedIn ? null : f < T.paid ? meSigned : f < T.hatch + 100 ? mePaid : f < T.result ? meHatched : meDone
  const sheet = f >= T.sheet && f < T.signed ? signInSheet(f < T.sheet + 25 ? 'review' : f < T.sheet + 45 ? 'pending' : 'done') : null
  const toast = f >= T.paid && f < T.paid + 50 ? 'Paid 0.10 USDC · confirmed on Monad' : ''
  return {
    ready: true,
    walletState: f < T.signIn ? 'none' : signedIn ? 'signedIn' : 'needsSignIn',
    walletAddress: f >= T.signIn ? ME : null,
    address: signedIn ? ME : null,
    signerKind: signedIn ? 'wallet' : null,
    signerLabel: 'Wallet',
    me, tracks: [], parts: PARTS, sheet, toast, connecting: null,
    say: noop, refresh: asyncNoop, openWalletModal: noop, signInWithWallet: noop, changeLimit: async () => {},
    limitSheetOpen: false, openLimitSheet: noop, closeLimitSheet: noop, connectPasskey: async () => false,
    pay: asyncNoop, withdraw: async () => {}, confirmSheet: noop, cancelSheet: noop, signOut: noop,
  } as any
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
