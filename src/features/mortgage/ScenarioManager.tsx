import { useEffect, useState } from 'react'
import { Copy, Download, Pencil, Plus, Save, Trash2 } from 'lucide-react'
import { calculateMortgage, type MortgageInputs } from './calculations'
import { formatCurrency, formatDurationInMonths } from './currencyFormatting'
import { useScenarioStore, MAX_SAVED_SCENARIOS } from './scenarioStore'
import { getStorageWarning, storageWarningEvent } from './scenarioStorage'

type Props = {
  inputs: MortgageInputs
  onLoad: (inputs: MortgageInputs) => void
}

function ScenarioManager({ inputs, onLoad }: Props) {
  const scenarios = useScenarioStore((state) => state.scenarios)
  const saveScenario = useScenarioStore((state) => state.saveScenario)
  const renameScenario = useScenarioStore((state) => state.renameScenario)
  const updateScenario = useScenarioStore((state) => state.updateScenario)
  const duplicateScenario = useScenarioStore((state) => state.duplicateScenario)
  const deleteScenario = useScenarioStore((state) => state.deleteScenario)
  const [name, setName] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [storageWarning, setStorageWarning] = useState(getStorageWarning())

  useEffect(() => {
    const handleWarning = (event: Event) => {
      setStorageWarning((event as CustomEvent<string>).detail)
    }
    window.addEventListener(storageWarningEvent, handleWarning)
    return () => window.removeEventListener(storageWarningEvent, handleWarning)
  }, [])

  const runAction = (action: () => void) => {
    setError(null)
    try {
      action()
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : 'The scenario could not be updated.',
      )
    }
  }

  const comparisons = scenarios.map((scenario) => ({
    scenario,
    result: calculateMortgage(scenario.inputs),
  }))

  const handleSave = () => {
    runAction(() => {
      if (!name.trim()) throw new RangeError('Enter a name for this scenario.')
      const id = saveScenario(name, inputs)
      setName('')
      setActiveId(id)
    })
  }

  const handleRename = (id: string) => {
    runAction(() => {
      renameScenario(id, editingName)
      setEditingId(null)
    })
  }

  return (
    <section
      className="panel scenarios-panel"
      aria-labelledby="scenarios-title"
    >
      <div className="schedule-heading">
        <div>
          <p className="eyebrow">SAVE & COMPARE</p>
          <h2 id="scenarios-title">Your scenarios</h2>
        </div>
        <span className="scenario-count">
          {scenarios.length} / {MAX_SAVED_SCENARIOS} saved
        </span>
      </div>
      <p className="scenarios-intro">
        Compare different down payments, rates, terms, and extra payments.
        Scenarios stay in this browser.
      </p>

      <div className="scenario-save-row">
        <label className="sr-only" htmlFor="scenario-name">
          Scenario name
        </label>
        <input
          id="scenario-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={40}
          placeholder="Name this estimate"
        />
        <button
          className="button-primary"
          type="button"
          onClick={handleSave}
          disabled={scenarios.length >= MAX_SAVED_SCENARIOS}
        >
          <Plus size={15} /> Save scenario
        </button>
        {activeId && scenarios.some((scenario) => scenario.id === activeId) && (
          <button
            className="button-secondary"
            type="button"
            onClick={() => runAction(() => updateScenario(activeId, inputs))}
          >
            <Save size={14} /> Update loaded
          </button>
        )}
      </div>
      {error && (
        <p className="inline-error" role="alert">
          {error}
        </p>
      )}
      {storageWarning && (
        <p className="storage-warning" role="status">
          {storageWarning}
        </p>
      )}

      {scenarios.length > 0 ? (
        <div className="scenario-list">
          {scenarios.map((scenario) => {
            const result = calculateMortgage(scenario.inputs)
            const isEditing = editingId === scenario.id
            return (
              <article
                className={`scenario-card ${activeId === scenario.id ? 'scenario-active' : ''}`}
                key={scenario.id}
              >
                <div className="scenario-card-main">
                  {isEditing ? (
                    <div className="scenario-rename">
                      <label
                        className="sr-only"
                        htmlFor={`rename-${scenario.id}`}
                      >
                        Rename scenario
                      </label>
                      <input
                        id={`rename-${scenario.id}`}
                        value={editingName}
                        maxLength={40}
                        onChange={(event) => setEditingName(event.target.value)}
                      />
                      <button
                        className="text-button"
                        type="button"
                        onClick={() => handleRename(scenario.id)}
                      >
                        Save name
                      </button>
                      <button
                        className="text-button muted-button"
                        type="button"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="scenario-name-row">
                      <strong>{scenario.name}</strong>
                      <button
                        className="icon-quiet small-icon"
                        type="button"
                        aria-label={`Rename ${scenario.name}`}
                        onClick={() => {
                          setEditingName(scenario.name)
                          setEditingId(scenario.id)
                        }}
                      >
                        <Pencil size={13} />
                      </button>
                    </div>
                  )}
                  <span>
                    {formatCurrency(result.estimatedMonthlyCost)} / month ·{' '}
                    {formatDurationInMonths(result.payoffMonths)}
                  </span>
                </div>
                <div className="scenario-actions">
                  <button
                    className="button-secondary"
                    type="button"
                    onClick={() => {
                      onLoad(scenario.inputs)
                      setActiveId(scenario.id)
                      setError(null)
                    }}
                  >
                    <Download size={13} /> Load
                  </button>
                  <button
                    className="icon-quiet small-icon"
                    type="button"
                    aria-label={`Duplicate ${scenario.name}`}
                    title="Duplicate"
                    disabled={scenarios.length >= MAX_SAVED_SCENARIOS}
                    onClick={() =>
                      runAction(() => {
                        const id = duplicateScenario(scenario.id)
                        setActiveId(id)
                      })
                    }
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    className="icon-quiet small-icon danger-icon"
                    type="button"
                    aria-label={`Delete ${scenario.name}`}
                    title="Delete"
                    onClick={() =>
                      runAction(() => {
                        deleteScenario(scenario.id)
                        if (activeId === scenario.id) setActiveId(null)
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="scenario-empty">
          Save your first estimate to compare options side by side.
        </div>
      )}

      {comparisons.length > 1 && (
        <div className="comparison-wrap">
          <p className="eyebrow">SIDE-BY-SIDE COMPARISON</p>
          <div
            className="table-scroll comparison-scroll"
            tabIndex={0}
            aria-label="Scenario comparison"
          >
            <table
              className="comparison-table"
              aria-label="Scenario comparison"
            >
              <thead>
                <tr>
                  <th scope="col">Estimate</th>
                  <th scope="col">Down payment</th>
                  <th scope="col">Rate</th>
                  <th scope="col">Term</th>
                  <th scope="col">Monthly cost</th>
                  <th scope="col">Total interest</th>
                  <th scope="col">Payoff</th>
                </tr>
              </thead>
              <tbody>
                {comparisons.map(({ scenario, result }) => (
                  <tr key={scenario.id}>
                    <th scope="row">{scenario.name}</th>
                    <td>
                      {formatCurrency(scenario.inputs.downPayment)}{' '}
                      <span className="comparison-muted">
                        ({result.downPaymentPercent.toFixed(1)}%)
                      </span>
                    </td>
                    <td>{scenario.inputs.annualInterestRate.toFixed(2)}%</td>
                    <td>{scenario.inputs.termYears} yr</td>
                    <td>{formatCurrency(result.estimatedMonthlyCost)}</td>
                    <td>{formatCurrency(result.totalInterest)}</td>
                    <td>{formatDurationInMonths(result.payoffMonths)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="comparison-disclaimer">
            Illustrative calculations only—not lender offers or guaranteed
            terms.
          </p>
        </div>
      )}
    </section>
  )
}

export default ScenarioManager
