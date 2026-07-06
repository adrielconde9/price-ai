export type PricingModelId =
  | 'subscription'
  | 'usage'
  | 'token'
  | 'outcome'
  | 'hybrid'

export interface BusinessInputs {
  customers: number
  actionsPerCustomer: number
  inputTokensPerAction: number
  outputTokensPerAction: number
  successRate: number
  fixedMonthlyCost: number
  nonAiCostPerAction: number
  supportCostPerCustomer: number
  inputTokenCost: number
  outputTokenCost: number
}

export interface PricingInputs {
  subscriptionFee: number
  usagePrice: number
  tokenInputPrice: number
  tokenOutputPrice: number
  outcomePrice: number
  hybridBaseFee: number
  hybridIncludedActions: number
  hybridOveragePrice: number
}

export interface Scenario {
  name: string
  business: BusinessInputs
  pricing: PricingInputs
}

export interface ModelResult {
  id: PricingModelId
  label: string
  shortLabel: string
  revenue: number
  cost: number
  profit: number
  margin: number
  arpa: number
  breakEvenCustomers: number | null
  billingUnits: number
  billingUnitLabel: string
}

export interface ChartPoint {
  scale: number
  customers: number
  subscription: number
  usage: number
  token: number
  outcome: number
  hybrid: number
}

export interface ProviderModelPrice {
  id: string
  provider: string
  model: string
  category: string
  inputTokenCost: number
  outputTokenCost: number
  context: string
  sourceLabel: string
  sourceUrl: string
  notes?: string
}
