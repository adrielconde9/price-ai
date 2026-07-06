import { MODEL_META } from './data'
import type {
  BusinessInputs,
  ChartPoint,
  ModelResult,
  PricingInputs,
  PricingModelId,
  Scenario,
} from './types'

const MODEL_IDS = Object.keys(MODEL_META) as PricingModelId[]

export function calculateCost(business: BusinessInputs): number {
  const actions = business.customers * business.actionsPerCustomer
  const inputCost =
    (actions * business.inputTokensPerAction * business.inputTokenCost) /
    1_000_000
  const outputCost =
    (actions * business.outputTokensPerAction * business.outputTokenCost) /
    1_000_000

  return (
    business.fixedMonthlyCost +
    inputCost +
    outputCost +
    actions * business.nonAiCostPerAction +
    business.customers * business.supportCostPerCustomer
  )
}

function revenueFor(
  id: PricingModelId,
  business: BusinessInputs,
  pricing: PricingInputs,
): { revenue: number; billingUnits: number; billingUnitLabel: string } {
  const actions = business.customers * business.actionsPerCustomer
  const successfulOutcomes = actions * (business.successRate / 100)
  const inputTokens = actions * business.inputTokensPerAction
  const outputTokens = actions * business.outputTokensPerAction
  const overageActions =
    business.customers *
    Math.max(0, business.actionsPerCustomer - pricing.hybridIncludedActions)

  switch (id) {
    case 'subscription':
      return {
        revenue: business.customers * pricing.subscriptionFee,
        billingUnits: business.customers,
        billingUnitLabel: 'subscriptions',
      }
    case 'usage':
      return {
        revenue: actions * pricing.usagePrice,
        billingUnits: actions,
        billingUnitLabel: 'billable actions',
      }
    case 'token':
      return {
        revenue:
          (inputTokens * pricing.tokenInputPrice) / 1_000_000 +
          (outputTokens * pricing.tokenOutputPrice) / 1_000_000,
        billingUnits: inputTokens + outputTokens,
        billingUnitLabel: 'tokens',
      }
    case 'outcome':
      return {
        revenue: successfulOutcomes * pricing.outcomePrice,
        billingUnits: successfulOutcomes,
        billingUnitLabel: 'successful outcomes',
      }
    case 'hybrid':
      return {
        revenue:
          business.customers * pricing.hybridBaseFee +
          overageActions * pricing.hybridOveragePrice,
        billingUnits: overageActions,
        billingUnitLabel: 'overage actions',
      }
  }
}

function resultFor(
  id: PricingModelId,
  business: BusinessInputs,
  pricing: PricingInputs,
): ModelResult {
  const { revenue, billingUnits, billingUnitLabel } = revenueFor(
    id,
    business,
    pricing,
  )
  const cost = calculateCost(business)
  const profit = revenue - cost
  const contributionPerCustomer =
    business.customers > 0
      ? (revenue - (cost - business.fixedMonthlyCost)) / business.customers
      : 0
  const breakEvenCustomers =
    contributionPerCustomer > 0
      ? Math.ceil(business.fixedMonthlyCost / contributionPerCustomer)
      : null

  return {
    id,
    label: MODEL_META[id].label,
    shortLabel: MODEL_META[id].shortLabel,
    revenue,
    cost,
    profit,
    margin: revenue > 0 ? (profit / revenue) * 100 : 0,
    arpa: business.customers > 0 ? revenue / business.customers : 0,
    breakEvenCustomers,
    billingUnits,
    billingUnitLabel,
  }
}

export function calculateModels(scenario: Scenario): ModelResult[] {
  return MODEL_IDS.map((id) =>
    resultFor(id, scenario.business, scenario.pricing),
  )
}

export function buildSensitivityData(scenario: Scenario): ChartPoint[] {
  return [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((scale) => {
    const scaledScenario = {
      ...scenario,
      business: {
        ...scenario.business,
        customers: Math.max(1, Math.round(scenario.business.customers * scale)),
      },
    }
    const results = calculateModels(scaledScenario)
    const point = {
      scale,
      customers: scaledScenario.business.customers,
    } as ChartPoint

    results.forEach((result) => {
      point[result.id] = result.profit
    })

    return point
  })
}

export function getWinner(results: ModelResult[]): ModelResult {
  return results.reduce((best, current) =>
    current.profit > best.profit ? current : best,
  )
}
