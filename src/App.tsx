import {
  useMemo,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Database,
  Download,
  ExternalLink,
  Github,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DEFAULT_SCENARIO, MODEL_META, PRESETS } from './data'
import {
  buildSensitivityData,
  calculateCost,
  calculateModels,
  getWinner,
} from './engine'
import {
  DEFAULT_PROVIDER_MODEL_ID,
  PROVIDER_MODEL_PRICES,
  PROVIDER_PRICE_VERIFIED_ON,
} from './providerPricing'
import type {
  BusinessInputs,
  ModelResult,
  PricingInputs,
  PricingModelId,
  ProviderModelPrice,
  Scenario,
} from './types'

type Tab = 'economics' | 'pricing'

const CUSTOM_MODEL_STORAGE_KEY = 'price-ai-custom-models'

interface FieldProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  prefix?: string
  suffix?: string
  hint?: string
  onChange: (value: number) => void
}

const businessFields: Array<{
  key: keyof BusinessInputs
  label: string
  min: number
  max: number
  step: number
  prefix?: string
  suffix?: string
  hint?: string
}> = [
  {
    key: 'customers',
    label: 'Active customers',
    min: 10,
    max: 10000,
    step: 10,
    hint: 'Paying accounts each month',
  },
  {
    key: 'actionsPerCustomer',
    label: 'Actions / customer',
    min: 10,
    max: 10000,
    step: 10,
    suffix: '/mo',
  },
  {
    key: 'inputTokensPerAction',
    label: 'Input tokens / action',
    min: 100,
    max: 10000,
    step: 100,
  },
  {
    key: 'outputTokensPerAction',
    label: 'Output tokens / action',
    min: 50,
    max: 5000,
    step: 50,
  },
  {
    key: 'successRate',
    label: 'Successful outcome rate',
    min: 1,
    max: 100,
    step: 0.5,
    suffix: '%',
  },
  {
    key: 'fixedMonthlyCost',
    label: 'Fixed monthly cost',
    min: 0,
    max: 100000,
    step: 1000,
    prefix: '$',
  },
  {
    key: 'nonAiCostPerAction',
    label: 'Other variable cost',
    min: 0,
    max: 1,
    step: 0.001,
    prefix: '$',
    suffix: '/action',
  },
  {
    key: 'supportCostPerCustomer',
    label: 'Support cost',
    min: 0,
    max: 100,
    step: 0.5,
    prefix: '$',
    suffix: '/customer',
  },
  {
    key: 'inputTokenCost',
    label: 'Input token cost',
    min: 0.01,
    max: 20,
    step: 0.01,
    prefix: '$',
    suffix: '/1M',
  },
  {
    key: 'outputTokenCost',
    label: 'Output token cost',
    min: 0.01,
    max: 60,
    step: 0.01,
    prefix: '$',
    suffix: '/1M',
  },
]

const pricingFields: Array<{
  key: keyof PricingInputs
  label: string
  model: PricingModelId
  min: number
  max: number
  step: number
  prefix?: string
  suffix?: string
}> = [
  {
    key: 'subscriptionFee',
    label: 'Monthly plan',
    model: 'subscription',
    min: 1,
    max: 2000,
    step: 1,
    prefix: '$',
  },
  {
    key: 'usagePrice',
    label: 'Price per action',
    model: 'usage',
    min: 0.001,
    max: 10,
    step: 0.001,
    prefix: '$',
  },
  {
    key: 'tokenInputPrice',
    label: 'Input price',
    model: 'token',
    min: 0.01,
    max: 100,
    step: 0.01,
    prefix: '$',
    suffix: '/1M',
  },
  {
    key: 'tokenOutputPrice',
    label: 'Output price',
    model: 'token',
    min: 0.01,
    max: 200,
    step: 0.01,
    prefix: '$',
    suffix: '/1M',
  },
  {
    key: 'outcomePrice',
    label: 'Price per outcome',
    model: 'outcome',
    min: 0.01,
    max: 100,
    step: 0.01,
    prefix: '$',
  },
  {
    key: 'hybridBaseFee',
    label: 'Platform fee',
    model: 'hybrid',
    min: 0,
    max: 1000,
    step: 1,
    prefix: '$',
  },
  {
    key: 'hybridIncludedActions',
    label: 'Included actions',
    model: 'hybrid',
    min: 0,
    max: 5000,
    step: 25,
  },
  {
    key: 'hybridOveragePrice',
    label: 'Overage price',
    model: 'hybrid',
    min: 0,
    max: 10,
    step: 0.001,
    prefix: '$',
    suffix: '/action',
  },
]

function loadInitialScenario(): Scenario {
  try {
    const encoded = new URLSearchParams(window.location.search).get('scenario')
    return encoded
      ? (JSON.parse(decodeURIComponent(atob(encoded))) as Scenario)
      : structuredClone(DEFAULT_SCENARIO)
  } catch {
    return structuredClone(DEFAULT_SCENARIO)
  }
}

function loadCustomProviderModels(): ProviderModelPrice[] {
  try {
    const stored = window.localStorage.getItem(CUSTOM_MODEL_STORAGE_KEY)
    return stored ? (JSON.parse(stored) as ProviderModelPrice[]) : []
  } catch {
    return []
  }
}

function saveCustomProviderModels(models: ProviderModelPrice[]) {
  try {
    window.localStorage.setItem(CUSTOM_MODEL_STORAGE_KEY, JSON.stringify(models))
  } catch {
    // Local storage may be disabled in some embedded browsers.
  }
}

function money(value: number, compact = false): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: compact ? 1 : value < 10 ? 2 : 0,
  }).format(value)
}

function number(value: number, compact = false): string {
  return new Intl.NumberFormat('en-US', {
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value)
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Some embedded browsers block Clipboard API writes even on localhost.
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.left = '-9999px'
  document.body.appendChild(textarea)
  textarea.select()

  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
  }
}

function Field({
  label,
  value,
  min,
  max,
  step,
  prefix,
  suffix,
  hint,
  onChange,
}: FieldProps) {
  const progress = ((value - min) / (max - min)) * 100

  return (
    <div className="field">
      <div className="field-heading">
        <div>
          <label>{label}</label>
          {hint && <span className="field-hint">{hint}</span>}
        </div>
        <div className="number-wrap">
          {prefix && <span>{prefix}</span>}
          <input
            aria-label={label}
            type="number"
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={(event) => onChange(Number(event.target.value))}
          />
          {suffix && <span>{suffix}</span>}
        </div>
      </div>
      <input
        aria-label={`${label} slider`}
        className="range"
        type="range"
        value={Math.min(max, Math.max(min, value))}
        min={min}
        max={max}
        step={step}
        style={{ '--progress': `${progress}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  )
}

function ModelCard({
  result,
  rank,
  active,
  onClick,
}: {
  result: ModelResult
  rank: number
  active: boolean
  onClick: () => void
}) {
  const color = MODEL_META[result.id].color
  return (
    <button
      className={`model-card ${active ? 'active' : ''}`}
      style={{ '--model-color': color } as CSSProperties}
      onClick={onClick}
    >
      <div className="model-card-top">
        <span className="model-dot" />
        <span className="model-rank">#{rank}</span>
      </div>
      <h3>{result.shortLabel}</h3>
      <p className="model-description">{MODEL_META[result.id].description}</p>
      <div className="model-profit">
        <span>Monthly profit</span>
        <strong className={result.profit < 0 ? 'negative' : ''}>
          {money(result.profit, true)}
        </strong>
      </div>
      <div className="model-mini-stats">
        <span>
          Margin <b>{result.margin.toFixed(1)}%</b>
        </span>
        <span>
          ARPA <b>{money(result.arpa)}</b>
        </span>
      </div>
      <span className="model-open">
        Inspect <ChevronRight size={14} />
      </span>
    </button>
  )
}

function Metric({
  label,
  value,
  note,
  tone,
}: {
  label: string
  value: string
  note: string
  tone?: 'positive' | 'negative'
}) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong className={tone}>{value}</strong>
      <small>{note}</small>
    </div>
  )
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: number
}) {
  if (!active || !payload) return null
  return (
    <div className="chart-tooltip">
      <span>{number(label ?? 0)} customers</span>
      {payload
        .slice()
        .sort((a, b) => b.value - a.value)
        .map((item) => (
          <div key={item.name}>
            <i style={{ background: item.color }} />
            <span>{MODEL_META[item.name as PricingModelId].shortLabel}</span>
            <b>{money(item.value, true)}</b>
          </div>
        ))}
    </div>
  )
}

export default function App() {
  const [scenario, setScenario] = useState<Scenario>(loadInitialScenario)
  const [tab, setTab] = useState<Tab>('economics')
  const [selectedModel, setSelectedModel] =
    useState<PricingModelId>('subscription')
  const [copied, setCopied] = useState(false)
  const [appliedProviderModelId, setAppliedProviderModelId] = useState<
    string | null
  >(null)
  const [customProviderModels, setCustomProviderModels] = useState<
    ProviderModelPrice[]
  >(loadCustomProviderModels)
  const [providerModelId, setProviderModelId] = useState(
    DEFAULT_PROVIDER_MODEL_ID,
  )
  const [modelDraft, setModelDraft] = useState({
    provider: '',
    model: '',
    inputTokenCost: 0.25,
    outputTokenCost: 1,
  })

  const results = useMemo(() => calculateModels(scenario), [scenario])
  const ranked = useMemo(
    () => [...results].sort((a, b) => b.profit - a.profit),
    [results],
  )
  const providerModels = useMemo(
    () => [...PROVIDER_MODEL_PRICES, ...customProviderModels],
    [customProviderModels],
  )
  const providerGroups = useMemo(
    () =>
      providerModels.reduce<Record<string, ProviderModelPrice[]>>(
        (groups, model) => {
          groups[model.provider] = [...(groups[model.provider] ?? []), model]
          return groups
        },
        {},
      ),
    [providerModels],
  )
  const selectedProviderModel =
    providerModels.find((model) => model.id === providerModelId) ??
    providerModels[0]
  const winner = getWinner(results)
  const selected = results.find((result) => result.id === selectedModel)!
  const chartData = useMemo(() => buildSensitivityData(scenario), [scenario])
  const totalActions =
    scenario.business.customers * scenario.business.actionsPerCustomer
  const monthlyCost = calculateCost(scenario.business)
  const secondPlace = ranked[1]
  const profitLift =
    secondPlace.profit === 0
      ? 0
      : ((winner.profit - secondPlace.profit) /
          Math.max(Math.abs(secondPlace.profit), 1)) *
        100

  function updateBusiness(key: keyof BusinessInputs, value: number) {
    setAppliedProviderModelId(null)
    setScenario((current) => ({
      ...current,
      name: 'Custom scenario',
      business: { ...current.business, [key]: value },
    }))
  }

  function updatePricing(key: keyof PricingInputs, value: number) {
    setScenario((current) => ({
      ...current,
      name: 'Custom scenario',
      pricing: { ...current.pricing, [key]: value },
    }))
  }

  function applyPreset(preset: Scenario) {
    setScenario(structuredClone(preset))
    setSelectedModel('subscription')
    setAppliedProviderModelId(null)
  }

  function applyProviderModel(model: ProviderModelPrice) {
    setScenario((current) => ({
      ...current,
      name: 'Custom scenario',
      business: {
        ...current.business,
        inputTokenCost: model.inputTokenCost,
        outputTokenCost: model.outputTokenCost,
      },
    }))
    setAppliedProviderModelId(model.id)
  }

  function addCustomProviderModel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const provider = modelDraft.provider.trim()
    const model = modelDraft.model.trim()

    if (!provider || !model) return

    const customModel: ProviderModelPrice = {
      id: `custom:${crypto.randomUUID()}`,
      provider,
      model,
      category: 'Custom',
      inputTokenCost: Number(modelDraft.inputTokenCost),
      outputTokenCost: Number(modelDraft.outputTokenCost),
      context: 'User-added model pricing',
      sourceLabel: 'Custom',
      sourceUrl: '',
      notes: 'Stored locally in this browser.',
    }

    setCustomProviderModels((current) => {
      const next = [...current, customModel]
      saveCustomProviderModels(next)
      return next
    })
    setProviderModelId(customModel.id)
    setModelDraft({
      provider: '',
      model: '',
      inputTokenCost: 0.25,
      outputTokenCost: 1,
    })
  }

  function clearCustomProviderModels() {
    setCustomProviderModels([])
    saveCustomProviderModels([])
    setProviderModelId(DEFAULT_PROVIDER_MODEL_ID)
    setAppliedProviderModelId(null)
  }

  async function copyShareLink() {
    const encoded = btoa(encodeURIComponent(JSON.stringify(scenario)))
    const url = `${window.location.origin}${window.location.pathname}?scenario=${encoded}`
    const didCopy = await copyTextToClipboard(url)
    setCopied(didCopy)

    if (didCopy) {
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  function exportScenario() {
    const blob = new Blob([JSON.stringify(scenario, null, 2)], {
      type: 'application/json',
    })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'price-ai-scenario.json'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Price AI home">
          <span className="brand-mark">
            <span />
            <span />
            <span />
          </span>
          PRICE AI
        </a>
        <div className="topbar-actions">
          <span className="live-pill">
            <i /> Live model
          </span>
          <a
            className="icon-button"
            href="https://github.com/adrielconde9/price-ai"
            target="_blank"
            rel="noreferrer"
            aria-label="View source on GitHub"
          >
            <Github size={18} />
          </a>
          <button className="button secondary" onClick={exportScenario}>
            <Download size={15} /> Export
          </button>
          <button className="button primary" onClick={copyShareLink}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copied' : 'Share model'}
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="eyebrow">
            <Sparkles size={14} />
            AI MONETIZATION WORKBENCH
          </div>
          <h1>
            Price the value,
            <br />
            <em>not the guesswork.</em>
          </h1>
          <p>
            Stress-test five pricing models against the same unit economics.
            Find the model that survives your growth curve before your
            customers do it for you.
          </p>
          <div className="hero-summary">
            <span>Current scenario</span>
            <strong>{scenario.name}</strong>
            <i />
            <span>{number(totalActions, true)} AI actions / month</span>
          </div>
        </section>

        <section className="workspace">
          <aside className="control-panel">
            <div className="panel-title">
              <div>
                <span className="section-kicker">01 / ASSUMPTIONS</span>
                <h2>Shape the business</h2>
              </div>
              <SlidersHorizontal size={19} />
            </div>

            <div className="presets" aria-label="Scenario presets">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  className={scenario.name === preset.name ? 'selected' : ''}
                  onClick={() => applyPreset(preset)}
                >
                  {preset.name}
                </button>
              ))}
            </div>

            <div className="tabs">
              <button
                className={tab === 'economics' ? 'active' : ''}
                onClick={() => setTab('economics')}
              >
                Unit economics
              </button>
              <button
                className={tab === 'pricing' ? 'active' : ''}
                onClick={() => setTab('pricing')}
              >
                Price book
              </button>
            </div>

            <div className="fields">
              {tab === 'economics'
                ? businessFields.map(({ key, ...field }) => (
                    <Field
                      key={key}
                      {...field}
                      value={scenario.business[key]}
                      onChange={(value) => updateBusiness(key, value)}
                    />
                  ))
                : pricingFields.map((field, index) => {
                    const previous = pricingFields[index - 1]
                    const showModelLabel =
                      !previous || previous.model !== field.model
                    const { key, ...fieldProps } = field
                    return (
                      <div key={key}>
                        {showModelLabel && (
                          <div
                            className="pricing-group"
                            style={
                              {
                                '--model-color': MODEL_META[field.model].color,
                              } as CSSProperties
                            }
                          >
                            <span />
                            {MODEL_META[field.model].label}
                          </div>
                        )}
                        <Field
                          {...fieldProps}
                          value={scenario.pricing[key]}
                          onChange={(value) =>
                            updatePricing(key, value)
                          }
                        />
                      </div>
                    )
                  })}
            </div>

            <section className="provider-library">
              <div className="provider-heading">
                <div>
                  <span className="section-kicker">AI COST LIBRARY</span>
                  <h3>Provider model costs</h3>
                </div>
                <Database size={17} />
              </div>
              <p>
                Top 5 provider defaults verified {PROVIDER_PRICE_VERIFIED_ON}.
                Prices exclude caching, batch discounts, tools, and enterprise
                terms.
              </p>

              <label className="select-label" htmlFor="provider-model">
                Choose model
              </label>
              <select
                id="provider-model"
                className="provider-select"
                value={selectedProviderModel.id}
                onChange={(event) => setProviderModelId(event.target.value)}
              >
                {Object.entries(providerGroups).map(([provider, models]) => (
                  <optgroup key={provider} label={provider}>
                    {models.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.model} · {money(model.inputTokenCost)}/
                        {money(model.outputTokenCost)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>

              <div className="provider-card">
                <div>
                  <span>{selectedProviderModel.provider}</span>
                  <strong>{selectedProviderModel.model}</strong>
                </div>
                <div className="provider-price-grid">
                  <span>
                    Input <b>{money(selectedProviderModel.inputTokenCost)}</b>
                    /1M
                  </span>
                  <span>
                    Output <b>{money(selectedProviderModel.outputTokenCost)}</b>
                    /1M
                  </span>
                </div>
                <small>{selectedProviderModel.context}</small>
                {selectedProviderModel.notes && (
                  <small>{selectedProviderModel.notes}</small>
                )}
                <div className="provider-card-actions">
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => applyProviderModel(selectedProviderModel)}
                  >
                    Use costs
                  </button>
                  {appliedProviderModelId === selectedProviderModel.id && (
                    <span className="applied-badge">Applied</span>
                  )}
                  {selectedProviderModel.sourceUrl && (
                    <a
                      href={selectedProviderModel.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {selectedProviderModel.sourceLabel}
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>

              <form
                className="custom-model-form"
                onSubmit={addCustomProviderModel}
              >
                <div className="custom-model-heading">
                  <span>Add a custom model</span>
                  {customProviderModels.length > 0 && (
                    <button type="button" onClick={clearCustomProviderModels}>
                      Clear custom
                    </button>
                  )}
                </div>
                <input
                  aria-label="Custom provider"
                  placeholder="Provider"
                  value={modelDraft.provider}
                  onChange={(event) =>
                    setModelDraft((current) => ({
                      ...current,
                      provider: event.target.value,
                    }))
                  }
                />
                <input
                  aria-label="Custom model"
                  placeholder="Model"
                  value={modelDraft.model}
                  onChange={(event) =>
                    setModelDraft((current) => ({
                      ...current,
                      model: event.target.value,
                    }))
                  }
                />
                <div className="custom-price-row">
                  <input
                    aria-label="Custom input token cost"
                    type="number"
                    min="0"
                    step="0.01"
                    value={modelDraft.inputTokenCost}
                    onChange={(event) =>
                      setModelDraft((current) => ({
                        ...current,
                        inputTokenCost: Number(event.target.value),
                      }))
                    }
                  />
                  <input
                    aria-label="Custom output token cost"
                    type="number"
                    min="0"
                    step="0.01"
                    value={modelDraft.outputTokenCost}
                    onChange={(event) =>
                      setModelDraft((current) => ({
                        ...current,
                        outputTokenCost: Number(event.target.value),
                      }))
                    }
                  />
                </div>
                <button className="button secondary" type="submit">
                  <Plus size={14} /> Add model
                </button>
              </form>
            </section>

            <button
              className="reset-button"
              onClick={() => applyPreset(DEFAULT_SCENARIO)}
            >
              <RotateCcw size={14} /> Reset assumptions
            </button>
          </aside>

          <div className="results-panel">
            <div className="results-heading">
              <div>
                <span className="section-kicker">02 / MODEL COMPARISON</span>
                <h2>See what wins at this scale</h2>
              </div>
              <div className="cost-chip">
                <span>Monthly operating cost</span>
                <strong>{money(monthlyCost)}</strong>
              </div>
            </div>

            <div className="winner-banner">
              <div className="winner-icon">
                <Sparkles size={20} />
              </div>
              <div>
                <span>Best modeled profit</span>
                <strong>{winner.label}</strong>
              </div>
              <p>
                Generates <b>{money(winner.profit)}</b> in monthly profit,
                {profitLift > 0
                  ? ` ${profitLift.toFixed(0)}% ahead of ${secondPlace.shortLabel}.`
                  : ` narrowly ahead of ${secondPlace.shortLabel}.`}
              </p>
              <button onClick={() => setSelectedModel(winner.id)}>
                View model <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="model-grid">
              {ranked.map((result, index) => (
                <ModelCard
                  key={result.id}
                  result={result}
                  rank={index + 1}
                  active={selectedModel === result.id}
                  onClick={() => setSelectedModel(result.id)}
                />
              ))}
            </div>

            <section
              className="model-detail"
              style={
                {
                  '--model-color': MODEL_META[selected.id].color,
                } as CSSProperties
              }
            >
              <div className="detail-heading">
                <div>
                  <span className="section-kicker">SELECTED MODEL</span>
                  <h2>
                    <i />
                    {selected.label}
                  </h2>
                  <p>{MODEL_META[selected.id].description}</p>
                </div>
                <div className="detail-rank">
                  RANK
                  <strong>
                    {ranked.findIndex((item) => item.id === selected.id) + 1}
                    <span>/5</span>
                  </strong>
                </div>
              </div>

              <div className="metrics">
                <Metric
                  label="Revenue"
                  value={money(selected.revenue)}
                  note={`${number(selected.billingUnits, true)} ${selected.billingUnitLabel}`}
                />
                <Metric
                  label="Gross profit"
                  value={money(selected.profit)}
                  note="After modeled operating costs"
                  tone={selected.profit >= 0 ? 'positive' : 'negative'}
                />
                <Metric
                  label="Profit margin"
                  value={`${selected.margin.toFixed(1)}%`}
                  note={
                    selected.margin >= 60
                      ? 'Healthy room to reinvest'
                      : selected.margin >= 20
                        ? 'Viable, with limited cushion'
                        : 'Pricing pressure detected'
                  }
                  tone={selected.margin >= 20 ? 'positive' : 'negative'}
                />
                <Metric
                  label="Break-even"
                  value={
                    selected.breakEvenCustomers
                      ? `${number(selected.breakEvenCustomers)} customers`
                      : 'Not reached'
                  }
                  note={
                    selected.breakEvenCustomers
                      ? `${Math.max(0, scenario.business.customers - selected.breakEvenCustomers)} above threshold`
                      : 'Unit contribution is negative'
                  }
                />
              </div>
            </section>

            <section className="chart-card">
              <div className="chart-heading">
                <div>
                  <span className="section-kicker">03 / SENSITIVITY</span>
                  <h2>Profit as customer volume changes</h2>
                  <p>
                    Fixed costs stay constant. Usage per customer and success
                    rate hold steady.
                  </p>
                </div>
                <span className="chart-axis-label">MONTHLY PROFIT</span>
              </div>
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 10, right: 8, left: 4, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="#283025"
                      vertical={false}
                      strokeDasharray="3 5"
                    />
                    <XAxis
                      dataKey="customers"
                      tickFormatter={(value) => number(value, true)}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#899184', fontSize: 11 }}
                      dy={10}
                    />
                    <YAxis
                      tickFormatter={(value) => money(value, true)}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#899184', fontSize: 11 }}
                      width={58}
                    />
                    <ReferenceLine y={0} stroke="#657060" />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend
                      iconType="circle"
                      iconSize={7}
                      wrapperStyle={{
                        fontSize: 11,
                        paddingTop: 18,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                      }}
                      formatter={(value) =>
                        MODEL_META[value as PricingModelId].shortLabel
                      }
                    />
                    {(
                      Object.keys(MODEL_META) as PricingModelId[]
                    ).map((id) => (
                      <Line
                        key={id}
                        dataKey={id}
                        name={id}
                        type="monotone"
                        stroke={MODEL_META[id].color}
                        strokeWidth={selectedModel === id ? 3 : 1.5}
                        strokeOpacity={selectedModel === id ? 1 : 0.48}
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 0 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="takeaway">
              <span className="takeaway-number">04</span>
              <div>
                <span className="section-kicker">THE TAKEAWAY</span>
                <h2>
                  {winner.id === 'subscription'
                    ? 'Predictability is paying off.'
                    : winner.id === 'hybrid'
                      ? 'A base fee plus upside wins here.'
                      : `${winner.label} captures the most value.`}
                </h2>
                <p>
                  {winner.label} leads on modeled profit, but the best
                  commercial choice also depends on buyer preference, value
                  clarity, and revenue predictability. Use this result as a
                  pricing hypothesis—not a verdict.
                </p>
              </div>
              <div className="takeaway-delta">
                {winner.profit >= 0 ? (
                  <ArrowUpRight size={22} />
                ) : (
                  <ArrowDownRight size={22} />
                )}
                <strong>{money(winner.profit, true)}</strong>
                <span>modeled monthly profit</span>
              </div>
            </section>
          </div>
        </section>
      </main>

      <footer>
        <a className="brand footer-brand" href="#">
          <span className="brand-mark">
            <span />
            <span />
            <span />
          </span>
          PRICE AI
        </a>
        <p>
          A transparent model for better pricing conversations. Results are
          estimates, not financial advice.
        </p>
        <span>Built in the open · MIT</span>
      </footer>
    </div>
  )
}
