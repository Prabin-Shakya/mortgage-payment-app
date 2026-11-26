import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MortgageInputs } from './calculations'
import {
  isSavedScenario,
  notifyStorageWarning,
  scenarioStorage,
  type SavedScenario,
} from './scenarioStorage'

export const MAX_SAVED_SCENARIOS = 3

type ScenarioState = {
  scenarios: SavedScenario[]
  saveScenario: (name: string, inputs: MortgageInputs) => string
  renameScenario: (id: string, name: string) => void
  updateScenario: (id: string, inputs: MortgageInputs) => void
  duplicateScenario: (id: string) => string
  deleteScenario: (id: string) => void
}

function normalizeName(name: string) {
  const normalized = name.trim()
  if (!normalized) throw new RangeError('Scenario name cannot be empty.')
  if (normalized.length > 40)
    throw new RangeError('Scenario name cannot exceed 40 characters.')
  return normalized
}

function createScenario(name: string, inputs: MortgageInputs): SavedScenario {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    name: normalizeName(name),
    inputs: { ...inputs },
    createdAt: now,
    updatedAt: now,
  }
}

export const useScenarioStore = create<ScenarioState>()(
  persist(
    (set, get) => ({
      scenarios: [],
      saveScenario: (name, inputs) => {
        const normalizedName = normalizeName(name)
        if (get().scenarios.length >= MAX_SAVED_SCENARIOS) {
          throw new RangeError(
            `You can save up to ${MAX_SAVED_SCENARIOS} scenarios.`,
          )
        }
        const scenario = createScenario(normalizedName, inputs)
        set((state) => ({ scenarios: [...state.scenarios, scenario] }))
        return scenario.id
      },
      renameScenario: (id, name) => {
        const normalized = normalizeName(name)
        const scenario = get().scenarios.find((item) => item.id === id)
        if (!scenario)
          throw new RangeError('The selected scenario no longer exists.')
        set((state) => ({
          scenarios: state.scenarios.map((item) =>
            item.id === id
              ? {
                  ...item,
                  name: normalized,
                  updatedAt: new Date().toISOString(),
                }
              : item,
          ),
        }))
      },
      updateScenario: (id, inputs) => {
        if (!get().scenarios.some((item) => item.id === id)) {
          throw new RangeError('The selected scenario no longer exists.')
        }
        set((state) => ({
          scenarios: state.scenarios.map((item) =>
            item.id === id
              ? {
                  ...item,
                  inputs: { ...inputs },
                  updatedAt: new Date().toISOString(),
                }
              : item,
          ),
        }))
      },
      duplicateScenario: (id) => {
        const scenario = get().scenarios.find((item) => item.id === id)
        if (!scenario)
          throw new RangeError('The selected scenario no longer exists.')
        if (get().scenarios.length >= MAX_SAVED_SCENARIOS) {
          throw new RangeError(
            `You can save up to ${MAX_SAVED_SCENARIOS} scenarios.`,
          )
        }
        const copy = createScenario(`${scenario.name} copy`, scenario.inputs)
        set((state) => ({ scenarios: [...state.scenarios, copy] }))
        return copy.id
      },
      deleteScenario: (id) =>
        set((state) => ({
          scenarios: state.scenarios.filter((item) => item.id !== id),
        })),
    }),
    {
      name: 'mortgage-scenarios',
      version: 1,
      storage: scenarioStorage,
      partialize: (state) => ({ scenarios: state.scenarios }),
      migrate: (persistedState, version) => {
        if (
          version === 0 &&
          typeof persistedState === 'object' &&
          persistedState !== null &&
          'scenarios' in persistedState &&
          Array.isArray(persistedState.scenarios)
        ) {
          const scenarios = persistedState.scenarios
            .filter(isSavedScenario)
            .slice(0, MAX_SAVED_SCENARIOS)
          return { scenarios }
        }
        notifyStorageWarning(
          'Saved mortgage scenarios could not be migrated and have been reset.',
        )
        return { scenarios: [] }
      },
    },
  ),
)
