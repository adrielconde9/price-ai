import { describe, expect, it } from 'vitest'
import { DEFAULT_SCENARIO } from './data'
import {
  buildSensitivityData,
  calculateCost,
  calculateModels,
  getWinner,
} from './engine'
import type { Scenario } from './types'

function cloneScenario(scenario: Scenario): Scenario {
  return JSON.parse(JSON.stringify(scenario)) as Scenario
}

describe('pricing engine', () => {
  it('calculates modeled operating costs from usage and token economics', () => {
    expect(calculateCost(DEFAULT_SCENARIO.business)).toBeCloseTo(26595.95, 2)
  })

  it('calculates revenue, profit, margin, ARPA, and break-even per model', () => {
    const results = calculateModels(DEFAULT_SCENARIO)
    const subscription = results.find((result) => result.id === 'subscription')

    expect(subscription?.revenue).toBe(109650)
    expect(subscription?.profit).toBeCloseTo(83054.05, 2)
    expect(subscription?.margin).toBeCloseTo(75.7447, 4)
    expect(subscription?.arpa).toBe(129)
    expect(subscription?.breakEvenCustomers).toBe(152)
  })

  it('identifies the highest-profit pricing model for the default scenario', () => {
    const winner = getWinner(calculateModels(DEFAULT_SCENARIO))

    expect(winner.id).toBe('outcome')
    expect(winner.profit).toBeCloseTo(122487.25, 2)
  })

  it('marks break-even as unreachable when unit contribution is negative', () => {
    const scenario = cloneScenario(DEFAULT_SCENARIO)
    scenario.pricing.usagePrice = 0
    const usage = calculateModels(scenario).find((result) => result.id === 'usage')

    expect(usage?.revenue).toBe(0)
    expect(usage?.breakEvenCustomers).toBeNull()
  })

  it('builds customer-volume sensitivity points for every pricing model', () => {
    const data = buildSensitivityData(DEFAULT_SCENARIO)

    expect(data).toHaveLength(8)
    expect(data[0].customers).toBe(213)
    expect(data.at(-1)?.customers).toBe(1700)
    expect(data[3]).toMatchObject({
      customers: 850,
      subscription: expect.any(Number),
      usage: expect.any(Number),
      token: expect.any(Number),
      outcome: expect.any(Number),
      hybrid: expect.any(Number),
    })
  })
})
