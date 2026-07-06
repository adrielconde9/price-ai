# Price AI — AI Pricing Simulator

![Price AI preview](public/og.svg)

Price AI is a polished, public-portfolio-ready simulator for comparing AI provider costs and monetization strategies under the same business assumptions. It models subscription, usage-based, token-based, outcome-based, and hybrid pricing, then ranks them by revenue, cost, profit, margin, ARPA, and break-even customers.

It is built to look like a founder/operator tool, not a toy calculator.

## What it does

- Compares five pricing models side-by-side.
- Lets you tune customer count, usage, tokens, success rate, support cost, fixed cost, and model pricing.
- Shows a live “best modeled profit” winner.
- Charts profit sensitivity as customer volume changes.
- Includes current provider/model cost presets for OpenAI, Anthropic, Google Gemini, Mistral, and xAI.
- Lets users add custom provider/model pricing locally.
- Includes scenario presets for support copilots, dev tools, document APIs, and sales agents.
- Supports shareable scenario URLs and JSON exports.
- Ships with tests, linting, CI, and GitHub Pages deployment.

## Pricing models

| Model | Revenue logic |
| --- | --- |
| Subscription | `customers × monthly plan fee` |
| Usage-based | `monthly AI actions × price per action` |
| Token-based | `input tokens × input price + output tokens × output price` |
| Outcome-based | `successful outcomes × price per outcome` |
| Hybrid | `base platform fee + overage actions × overage price` |

Operating cost combines fixed monthly cost, token costs, non-AI variable cost per action, and support cost per customer.

## Provider model costs

Price AI includes editable defaults for five direct API providers. These defaults were checked against official provider pricing pages on July 6, 2026:

- [OpenAI API pricing](https://openai.com/api/pricing/)
- [Anthropic Claude pricing docs](https://platform.claude.com/docs/en/about-claude/pricing)
- [Google Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [Mistral API pricing](https://mistral.ai/pricing/api/)
- [xAI model docs](https://docs.x.ai/developers/models)

Provider prices change often. The simulator shows the source/date and lets users add custom model costs without changing the code.

## Tech stack

- React
- TypeScript
- Vite
- Recharts
- Vitest
- ESLint
- GitHub Actions + GitHub Pages

## Run locally

```bash
npm install
npm run dev
```

Then open the local Vite URL.

## Validate the repo

```bash
npm run lint
npm run test
npm run build
```

## Deploy to GitHub Pages

1. Create a repo named `price-ai` under your GitHub account.
2. Push this project to `main`.
3. In GitHub, open Settings → Pages.
4. Set the source to GitHub Actions.
5. The included workflow will build and deploy the `dist` folder.

If you rename the repo, update these references:

- `homepage` and `repository.url` in `package.json`
- the GitHub link in `src/App.tsx`

## Project structure

```txt
src/
  App.tsx          Interactive simulator UI
  data.ts         Model metadata and scenario presets
  engine.ts       Pricing math and sensitivity analysis
  engine.test.ts  Unit tests for the pricing engine
  styles.css      Visual system and responsive layout
```

## Roadmap ideas

- Add Monte Carlo uncertainty ranges for usage and conversion.
- Add export-to-PDF for pricing memos.
- Add “investor mode” with ARR, CAC payback, and burn multiple.
- Add saved scenarios backed by Supabase or local storage.
- Add OpenAI/Anthropic/Gemini provider preset costs.

## Disclaimer

This is a modeling tool for pricing conversations. It is not financial advice, and real pricing decisions should include customer research, willingness-to-pay testing, competitive context, and legal/accounting review.

## License

MIT © 2026 Adriel Conde
