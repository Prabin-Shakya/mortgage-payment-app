import { beforeEach, describe, expect, it } from 'vitest'
import {
  getStorageWarning,
  isSavedScenario,
  storageWarningEvent,
} from './scenarioStorage'
import { MAX_SAVED_SCENARIOS, useScenarioStore } from './scenarioStore'
import type { MortgageInputs } from './calculations'

const inputs: MortgageInputs = {
  homePrice: 420_000,
  downPayment: 84_000,
  annualInterestRate: 6.25,
  termYears: 30,
  annualPropertyTax: 4_800,
  annualInsurance: 1_800,
  monthlyPmi: 0,
  recurringExtra: 0,
  oneTimeExtra: 0,
  oneTimeMonth: null,
}

beforeEach(() => {
  useScenarioStore.setState({ scenarios: [] })
  useScenarioStore.persist.clearStorage()
})

describe('mortgage scenario persistence', () => {
  it('rejects saved scenarios with inputs outside calculator bounds', () => {
    const scenario = {
      id: 'scenario-id',
      name: 'Invalid price',
      inputs: { ...inputs, homePrice: 0 },
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    }

    expect(isSavedScenario(scenario)).toBe(false)
  })

  it('saves, reloads, edits, duplicates, and deletes scenario inputs', () => {
    const id = useScenarioStore.getState().saveScenario('Starter home', inputs)

    useScenarioStore.setState({ scenarios: [] })
    window.localStorage.setItem(
      'mortgage-scenarios',
      JSON.stringify({
        state: {
          scenarios: [
            {
              id,
              name: 'Starter home',
              inputs,
              createdAt: '2026-01-01',
              updatedAt: '2026-01-01',
            },
          ],
        },
        version: 1,
      }),
    )
    useScenarioStore.persist.rehydrate()
    expect(useScenarioStore.getState().scenarios[0]).toMatchObject({
      id,
      name: 'Starter home',
      inputs,
    })

    useScenarioStore.getState().renameScenario(id, 'Updated plan')
    useScenarioStore
      .getState()
      .updateScenario(id, { ...inputs, annualInterestRate: 5.75 })
    const duplicateId = useScenarioStore.getState().duplicateScenario(id)
    expect(useScenarioStore.getState().scenarios).toHaveLength(2)
    expect(
      useScenarioStore.getState().scenarios.find((item) => item.id === id)
        ?.name,
    ).toBe('Updated plan')
    expect(
      useScenarioStore
        .getState()
        .scenarios.find((item) => item.id === duplicateId)?.inputs
        .annualInterestRate,
    ).toBe(5.75)

    useScenarioStore.getState().deleteScenario(duplicateId)
    expect(
      useScenarioStore.getState().scenarios.map((item) => item.id),
    ).toEqual([id])
  })

  it('limits saved scenarios and rejects blank names', () => {
    expect(() =>
      useScenarioStore.getState().saveScenario('   ', inputs),
    ).toThrow(/cannot be empty/)
    for (let index = 1; index <= MAX_SAVED_SCENARIOS; index += 1) {
      useScenarioStore.getState().saveScenario(`Scenario ${index}`, inputs)
    }

    expect(() =>
      useScenarioStore.getState().saveScenario('Fourth', inputs),
    ).toThrow(/up to 3/)
    expect(() =>
      useScenarioStore
        .getState()
        .duplicateScenario(useScenarioStore.getState().scenarios[0].id),
    ).toThrow(/up to 3/)
  })

  it('clears malformed storage and emits a visible warning', () => {
    let warning = ''
    const onWarning = (event: Event) => {
      warning = (event as CustomEvent<string>).detail
    }
    window.addEventListener(storageWarningEvent, onWarning)
    window.localStorage.setItem('mortgage-scenarios', '{invalid json')

    useScenarioStore.persist.rehydrate()

    expect(window.localStorage.getItem('mortgage-scenarios')).toBeNull()
    expect(warning || getStorageWarning()).toMatch(/unreadable/)
    expect(useScenarioStore.getState().scenarios).toEqual([])
    window.removeEventListener(storageWarningEvent, onWarning)
  })
})
