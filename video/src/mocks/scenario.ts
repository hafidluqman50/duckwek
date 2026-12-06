// Which scripted scenario the mocks serve (plan 0025): the gameplay video (default) or the tutorial.
// A composition wraps its tree in <Scenario.Provider value={...}> to swap the data layer.
import { createContext, useContext } from 'react'

export interface ScenarioImpl { useSession: () => any; useRoomLive: (code: string | null, options?: { photoMs?: number }) => any }
export const Scenario = createContext<ScenarioImpl | null>(null)
export const useScenario = () => useContext(Scenario)
