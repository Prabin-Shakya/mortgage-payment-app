import { createJSONStorage, type StateStorage } from 'zustand/middleware'
import type { MortgageInputs } from './calculations'

export type SavedScenario = {
  id: string
  name: string
  inputs: MortgageInputs
  createdAt: string
  updatedAt: string
}

const STORAGE_WARNING_EVENT = 'mortgage-storage-warning'
let storageWarning: string | null = null

export const getStorageWarning = () => storageWarning

function warnStorage(message: string) {
  storageWarning = message
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(STORAGE_WARNING_EVENT, { detail: message }),
    )
  }
}

export function isSavedScenario(value: unknown): value is SavedScenario {
  if (typeof value !== 'object' || value === null) return false
  const scenario = value as Partial<SavedScenario>
  const inputs = scenario.inputs
  if (typeof inputs !== 'object' || inputs === null) return false
  const data = inputs as Partial<MortgageInputs>
  const numericFields: (keyof MortgageInputs)[] = [
    'homePrice',
    'downPayment',
    'annualInterestRate',
    'termYears',
    'annualPropertyTax',
    'annualInsurance',
    'monthlyPmi',
    'recurringExtra',
    'oneTimeExtra',
  ]
  const isStructurallyValid =
    typeof scenario.id === 'string' &&
    scenario.id.length > 0 &&
    typeof scenario.name === 'string' &&
    scenario.name.trim().length > 0 &&
    scenario.name.length <= 40 &&
    typeof scenario.createdAt === 'string' &&
    typeof scenario.updatedAt === 'string' &&
    numericFields.every((field) => {
      const fieldValue = data[field]
      return (
        typeof fieldValue === 'number' &&
        Number.isFinite(fieldValue) &&
        fieldValue >= 0
      )
    }) &&
    (data.oneTimeMonth === null || Number.isInteger(data.oneTimeMonth))
  if (!isStructurallyValid) return false

  const mortgageInputs = inputs as MortgageInputs
  const termMonths = Math.round(mortgageInputs.termYears * 12)
  return (
    mortgageInputs.homePrice > 0 &&
    mortgageInputs.downPayment <= mortgageInputs.homePrice &&
    mortgageInputs.annualInterestRate <= 50 &&
    mortgageInputs.termYears > 0 &&
    mortgageInputs.termYears <= 50 &&
    (mortgageInputs.oneTimeExtra === 0 ||
      (mortgageInputs.oneTimeMonth !== null &&
        mortgageInputs.oneTimeMonth >= 1 &&
        mortgageInputs.oneTimeMonth <= termMonths))
  )
}

const storage: StateStorage = {
  getItem(name) {
    try {
      const raw = window.localStorage.getItem(name)
      if (raw === null) return null

      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error
        window.localStorage.removeItem(name)
        warnStorage(
          'Saved mortgage scenarios were unreadable and have been reset.',
        )
        return null
      }

      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        !('state' in parsed)
      ) {
        window.localStorage.removeItem(name)
        warnStorage(
          'Saved mortgage scenarios had an unsupported format and were reset.',
        )
        return null
      }

      const stored = parsed as { state?: unknown; version?: unknown }
      if (typeof stored.version === 'number' && stored.version > 1) {
        window.localStorage.removeItem(name)
        warnStorage(
          'Saved mortgage scenarios came from a newer app version and were reset.',
        )
        return null
      }

      if (typeof stored.state !== 'object' || stored.state === null) {
        window.localStorage.removeItem(name)
        warnStorage(
          'Saved mortgage scenarios had an unsupported format and were reset.',
        )
        return null
      }

      const state = stored.state as { scenarios?: unknown }
      if (!Array.isArray(state.scenarios)) {
        window.localStorage.removeItem(name)
        warnStorage(
          'Saved mortgage scenarios were incomplete and have been reset.',
        )
        return null
      }

      const validScenarios = state.scenarios.filter(isSavedScenario).slice(0, 3)
      if (validScenarios.length !== state.scenarios.length) {
        warnStorage('Some invalid saved scenarios were removed.')
      }

      return JSON.stringify({
        ...stored,
        state: { ...state, scenarios: validScenarios },
      })
    } catch (error) {
      if (!(error instanceof DOMException)) throw error
      warnStorage(
        'Browser storage is unavailable. Scenarios will not persist in this browser.',
      )
      return null
    }
  },
  setItem(name, value) {
    try {
      window.localStorage.setItem(name, value)
    } catch (error) {
      if (!(error instanceof DOMException)) throw error
      warnStorage(
        'Browser storage could not save your scenarios. Check available storage and try again.',
      )
      throw error
    }
  },
  removeItem(name) {
    try {
      window.localStorage.removeItem(name)
    } catch (error) {
      if (!(error instanceof DOMException)) throw error
      warnStorage('Browser storage could not remove saved scenarios.')
      throw error
    }
  },
}

export const scenarioStorage = createJSONStorage(() => storage)

export function notifyStorageWarning(message: string) {
  warnStorage(message)
}

export const storageWarningEvent = STORAGE_WARNING_EVENT
