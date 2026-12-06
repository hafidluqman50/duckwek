// Plan 0025: the tutorial's scripted data layer (wallet, payments and sockets mocked; the race is the real engine).
// Timeline in frames at 30 fps. One engine step per Monad block = 12 frames (0.4 s).
import { useCurrentFrame } from 'remotion'
import type { Me, RoomState } from '@/lib/types'
import { TRACKS, MERAPI, PARTS, CODE, ME, ME_DUCK, players, grid, ticks, STEPS, result, settled } from './engine'
import type { ScenarioImpl } from '../mocks/scenario'

// Reels length (plan 0025 v1.3, ~32 s): the race is shown at 2.5× (one block every 5 frames instead of 12).
export const TICK = 5
export const SPEEDUP = 2.4
export const TT = (() => {
  const t = {
    home: 0, hostTap: 18, create: 26, pickKali: 40, pickMerapi: 56, createTap: 84, hosted: 92,
    player: 150, connect: 168, connectTap: 182, signIn: 192, sheet: 200, signTap: 214, signed: 236,
    join: 240, payTap: 262, paid: 270, hatch: 280, keepTap: 312, garage: 318, buyTap: 336, bought: 344,
    equipTap: 360, myDuck: 372, lobby: 372, startTap: 425, countdown: 430, race: 490,
  }
  const photo = t.race + (STEPS + 1) * TICK
  const resultAt = photo + 45
  return { ...t, photo, result: resultAt, end: resultAt + 105 }
})()

const noop = () => {}
const asyncNoop = async () => null as any

const room = (n: number, status = 'open'): RoomState => ({ code: CODE, name: 'GIK UGM Main Stage', host: players[0].address, hostName: players[0].name, track: MERAPI, maxDucks: 50, fillBots: true, status, players: players.slice(0, n), count: n } as RoomState)
// Join order: host at create; players 1..19 while the player onboards; the player (index 20) when the ticket is paid;
// the rest until the countdown, so the room fills to 50.
const roomAt = (f: number) => {
  if (f >= TT.countdown) return room(players.length, 'racing')
  if (f < TT.hosted) return room(1)
  if (f < TT.paid) return room(1 + Math.floor(((f - TT.hosted) / (TT.paid - TT.hosted)) * 19))
  return room(Math.min(players.length, 21 + Math.floor(((f - TT.paid) / (TT.countdown - 20 - TT.paid)) * (players.length - 21))))
}

const baseMe = { address: ME, earnings: '0', titles: [], activity: [] }
const meAt = (f: number): Me | null => {
  if (f < TT.signed) return null
  const usdc = f >= TT.bought ? '11300000' : f >= TT.paid ? '12300000' : '12400000'
  const spent = f >= TT.bought ? '1100000' : f >= TT.paid ? '100000' : '0'
  const parts = f >= TT.bought ? [0] : []
  const equipped = f >= TT.equipTap + 2 ? ME_DUCK.partTypeId : null
  const duck = f < TT.hatch ? null : { name: ME_DUCK.name, template: ME_DUCK.template, bodyColor: ME_DUCK.bodyColor, billColor: ME_DUCK.billColor, cosmetics: { hat: false, shades: true, scarf: false }, equippedPartTypeId: equipped, partSlot: equipped === null ? null : 'wings', partColor: equipped === null ? null : '#FFFFFF', races: f >= TT.result ? 1 : 0, titles: f >= TT.result ? 1 : 0, bestRank: null, status: f >= TT.result ? 'hatched' : 'egg' }
  return { ...baseMe, usdc, duck, session: { limit: '5000000', spent, deadline: '0' }, parts, licenses: parts } as any
}

const signInSheet = (status: 'review' | 'pending' | 'done') => ({ title: 'Sign in to DuckWek', rows: [{ label: 'Signature', value: 'One signature, valid 24 h' }, { label: 'Spending limit', value: 'Up to 5.00 USDC · DuckWek only' }, { label: 'Network fee', value: '0 · sponsored' }], status, pendingLabel: 'Signing you in…', doneLabel: 'Signed in', walletLabel: 'Wallet' })

// The host's phone (before TT.player) is signed in already.
const HOST_ME = { ...baseMe, address: players[0].address, usdc: '20000000', duck: { name: 'QuackJr', template: 'balanced', bodyColor: '#4ED1C5', billColor: '#FF9F1C', cosmetics: { hat: false, shades: false, scarf: false }, equippedPartTypeId: 1, races: 4, titles: 1, bestRank: 2, status: 'hatched' }, session: { limit: '5000000', spent: '0', deadline: '0' }, parts: [1], licenses: [1] } as any

const toastAt = (f: number) =>
  f >= TT.createTap + 4 && f < TT.createTap + 40 ? 'Room created · 1.00 USDC track rent paid' :
  f >= TT.paid && f < TT.paid + 30 ? 'Paid 0.10 USDC · confirmed on Monad' :
  f >= TT.bought && f < TT.bought + 28 ? 'Layangan Wings licence · 1.00 USDC' : ''

function useTutorialSession() {
  const f = useCurrentFrame()
  const host = f < TT.player
  const me = host ? HOST_ME : meAt(f)
  const signedIn = host || f >= TT.signed
  return {
    ready: true,
    walletState: host ? 'signedIn' : f < TT.signIn ? 'none' : signedIn ? 'signedIn' : 'needsSignIn',
    walletAddress: host ? players[0].address : f >= TT.signIn ? ME : null,
    address: signedIn ? (host ? players[0].address : ME) : null,
    signerKind: signedIn ? 'wallet' : null, signerLabel: 'Wallet',
    me, tracks: TRACKS, parts: PARTS,
    sheet: !host && f >= TT.sheet && f < TT.signed ? signInSheet(f < TT.signTap ? 'review' : f < TT.signTap + 12 ? 'pending' : 'done') : null,
    toast: toastAt(f), connecting: null,
    say: noop, refresh: asyncNoop, openWalletModal: noop, signInWithWallet: noop, changeLimit: async () => {},
    limitSheetOpen: false, openLimitSheet: noop, closeLimitSheet: noop, connectPasskey: async () => false,
    pay: asyncNoop, withdraw: async () => {}, confirmSheet: noop, cancelSheet: noop, signOut: noop,
  } as any
}

const EMPTY: never[] = []
const reset = () => {}
function useTutorialRoomLive() {
  const f = useCurrentFrame()
  const r = roomAt(f)
  const idle = { room: r, error: null, grid: null, tick: null, countdown: 0, phase: 'idle', result: null, settled: null, hatched: EMPTY, events: EMPTY, blockGap: null, cheers: EMPTY, reset }
  if (f < TT.countdown) return idle
  if (f < TT.race) return { ...idle, grid, countdown: Math.max(0, 2 - Math.floor((f - TT.countdown) / 30)), phase: 'countdown' }
  if (f < TT.photo) return { ...idle, grid, tick: ticks[Math.min(ticks.length - 1, Math.floor((f - TT.race) / TICK))], phase: 'race', blockGap: Math.round(400 / SPEEDUP) }
  const hatched = f >= TT.result ? [{ address: ME }] : EMPTY
  return { ...idle, grid, tick: ticks[ticks.length - 1], phase: f < TT.result ? 'photo' : 'result', result, settled: f >= TT.result + 30 ? settled : null, hatched, blockGap: 400 }
}

export const tutorialScenario: ScenarioImpl = { useSession: useTutorialSession, useRoomLive: useTutorialRoomLive }
