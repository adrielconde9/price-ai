import type { PricingModelId, Scenario } from './types'

export const MODEL_META: Record<
  PricingModelId,
  { label: string; shortLabel: string; description: string; color: string }
> = {
  subscription: {
    label: 'Subscription',
    shortLabel: 'Subscription',
    description: 'Predictable recurring fee per customer.',
    color: '#b6f264',
  },
  usage: {
    label: 'Usage-based',
    shortLabel: 'Usage',
    description: 'Customers pay for each AI action.',
    color: '#65d7ff',
  },
  token: {
    label: 'Token-based',
    shortLabel: 'Token',
    description: 'Input and output tokens are billed separately.',
    color: '#c9a7ff',
  },
  outcome: {
    label: 'Outcome-based',
    shortLabel: 'Outcome',
    description: 'Revenue follows successful customer outcomes.',
    color: '#ff9d76',
  },
  hybrid: {
    label: 'Hybrid',
    shortLabel: 'Hybrid',
    description: 'Platform fee plus usage above an allowance.',
    color: '#ffd166',
  },
}

export const DEFAULT_SCENARIO: Scenario = {
  name: 'Support copilot',
  business: {
    customers: 850,
    actionsPerCustomer: 420,
    inputTokensPerAction: 1200,
    outputTokensPerAction: 320,
    successRate: 72,
    fixedMonthlyCost: 18000,
    nonAiCostPerAction: 0.012,
    supportCostPerCustomer: 4.5,
    inputTokenCost: 0.55,
    outputTokenCost: 2.2,
  },
  pricing: {
    subscriptionFee: 129,
    usagePrice: 0.36,
    tokenInputPrice: 2.1,
    tokenOutputPrice: 7.8,
    outcomePrice: 0.58,
    hybridBaseFee: 49,
    hybridIncludedActions: 150,
    hybridOveragePrice: 0.29,
  },
}

export const PRESETS: Scenario[] = [
  DEFAULT_SCENARIO,
  {
    name: 'Dev tool',
    business: {
      customers: 2800,
      actionsPerCustomer: 760,
      inputTokensPerAction: 2100,
      outputTokensPerAction: 680,
      successRate: 64,
      fixedMonthlyCost: 36000,
      nonAiCostPerAction: 0.008,
      supportCostPerCustomer: 2.5,
      inputTokenCost: 0.8,
      outputTokenCost: 3.2,
    },
    pricing: {
      subscriptionFee: 39,
      usagePrice: 0.08,
      tokenInputPrice: 1.7,
      tokenOutputPrice: 6.5,
      outcomePrice: 0.18,
      hybridBaseFee: 19,
      hybridIncludedActions: 300,
      hybridOveragePrice: 0.06,
    },
  },
  {
    name: 'Document API',
    business: {
      customers: 190,
      actionsPerCustomer: 8400,
      inputTokensPerAction: 850,
      outputTokensPerAction: 180,
      successRate: 91,
      fixedMonthlyCost: 27000,
      nonAiCostPerAction: 0.019,
      supportCostPerCustomer: 18,
      inputTokenCost: 0.42,
      outputTokenCost: 1.7,
    },
    pricing: {
      subscriptionFee: 699,
      usagePrice: 0.075,
      tokenInputPrice: 1.55,
      tokenOutputPrice: 5.9,
      outcomePrice: 0.095,
      hybridBaseFee: 299,
      hybridIncludedActions: 3000,
      hybridOveragePrice: 0.065,
    },
  },
  {
    name: 'Sales agent',
    business: {
      customers: 420,
      actionsPerCustomer: 1100,
      inputTokensPerAction: 1800,
      outputTokensPerAction: 540,
      successRate: 8.5,
      fixedMonthlyCost: 42000,
      nonAiCostPerAction: 0.028,
      supportCostPerCustomer: 12,
      inputTokenCost: 0.65,
      outputTokenCost: 2.6,
    },
    pricing: {
      subscriptionFee: 349,
      usagePrice: 0.48,
      tokenInputPrice: 2.4,
      tokenOutputPrice: 8.8,
      outcomePrice: 9.5,
      hybridBaseFee: 149,
      hybridIncludedActions: 400,
      hybridOveragePrice: 0.39,
    },
  },
]
