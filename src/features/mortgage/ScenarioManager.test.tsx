import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MortgageInputs } from './calculations'
import ScenarioManager from './ScenarioManager'
import { useScenarioStore } from './scenarioStore'

const inputs: MortgageInputs = {
  homePrice: 420_000,
  downPayment: 84_000,
  annualInterestRate: 6.5,
  termYears: 30,
  annualPropertyTax: 4_200,
  annualInsurance: 1_800,
  monthlyPmi: 0,
  recurringExtra: 0,
  oneTimeExtra: 0,
  oneTimeMonth: null,
}

beforeEach(() => {
  window.localStorage.clear()
  useScenarioStore.setState({ scenarios: [] })
  useScenarioStore.persist.clearStorage()
})

describe('ScenarioManager', () => {
  it('saves, compares, and loads saved mortgage estimates', async () => {
    const user = userEvent.setup()
    const onLoad = vi.fn()
    render(<ScenarioManager inputs={inputs} onLoad={onLoad} />)

    fireEvent.change(screen.getByLabelText('Scenario name'), {
      target: { value: 'Plan A' },
    })
    await user.click(screen.getByRole('button', { name: /save scenario/i }))
    fireEvent.change(screen.getByLabelText('Scenario name'), {
      target: { value: 'Plan B' },
    })
    await user.click(screen.getByRole('button', { name: /save scenario/i }))

    expect(screen.getByText('SIDE-BY-SIDE COMPARISON')).toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'Scenario comparison' })
    expect(within(table).getByText('Plan A')).toBeInTheDocument()
    expect(within(table).getByText('Plan B')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Load' })[0])
    expect(onLoad).toHaveBeenCalledWith(inputs)
  })
})
