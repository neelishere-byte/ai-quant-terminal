# AI Quant Terminal 3.0

**Research and paper-trading dashboard · Demo data only · Live orders disabled**

Live site: https://neelishere-byte.github.io/ai-quant-terminal/

## What is included

The home page is a compact dashboard. Each card opens a separate workspace; use **Back to Dashboard** to return.

1. **Market Dashboard** — market/category selection, historical market data, charts and watchlist.
2. **AI Research Center** — research tools, market/event studies and forward-demo tracking.
3. **Performance & Results** — strategy snapshots, validation results and performance summaries.
4. **Strategy Lab** — historical CSV backtests, walk-forward tests, robustness/cost checks, regime research, strategy discovery and multi-market research.
5. **Forward Demo Bot** — prospective paper-test tracking; it is not connected to a broker.
6. **Paper Trading** — virtual orders, open/closed positions, stop-loss/take-profit controls, signal journal and risk-audit simulators.

Existing tools and result panels are kept inside their workspaces rather than placed on the home dashboard.

## Historical data

The published data file is `data/market-data.json`. At the time of this README update it contains five daily OHLC datasets:

| Dataset | Yahoo Finance symbol | Candles |
|---|---|---:|
| Gold futures | `GC=F` | 2,514 |
| Silver futures | `SI=F` | 2,513 |
| Crude oil futures | `CL=F` | 2,514 |
| NIFTY 50 | `^NSEI` | 2,466 |
| Bitcoin | `BTC-USD` | 3,652 |

Dates and counts change when the data refresh workflow succeeds. The source is Yahoo Finance through `yfinance`; availability, adjustments, delays and history length are controlled by that provider. The data is daily historical OHLC, not a live quote feed.

### Refreshing data

- GitHub Actions workflow: **Refresh historical market data**
- Schedule: weekdays at 01:25 UTC; it can also be run manually from the Actions tab.
- The workflow requests up to ten years of daily candles for gold futures, spot gold, silver, crude oil, NIFTY 50 and Bitcoin.
- If a symbol download fails, the workflow retains its previous dataset for that symbol and records the failure in `refresh_failures`.
- A successful refresh commits updated data to `data/market-data.json`.

## Validation and deployment

The **Validate AI Quant Terminal** workflow runs on pushes and pull requests to `main`. It checks:

- Inline JavaScript syntax.
- Historical market-data JSON structure and OHLC consistency.
- Required demo-only safety labels and critical paper-trading controls.
- Six workspace entry points, dashboard return navigation and representative existing feature controls.

GitHub Pages deploys the site from the repository. Check the **Actions** tab for the latest validation and Pages deployment result.

## Run locally

This is a static web app. From the repository root, run a local static server, for example:

```bash
python -m http.server 8000
```

Then open http://localhost:8000/ in a browser.

## Safety and limitations

- **No live trading:** this release is for historical research and virtual/paper workflows. It does not place real broker orders.
- **Not investment advice:** backtests and simulations are historical experiments, not forecasts or guarantees.
- **Execution assumptions:** results can differ from real fills because of spreads, commissions, slippage, liquidity, contract specifications, market hours and data quality.
- **Data coverage:** the current published daily data bundle contains the five datasets listed above. It is not a complete feed for every global market or every listed instrument.
- **Paper account:** virtual account state is stored in the browser; clearing browser storage or changing browsers/devices can affect that local state.

## Repository layout

- `index.html` — dashboard, workspaces and browser-side research/paper interface.
- `portfolio-risk-audit.js` — additional portfolio risk-audit logic.
- `data/market-data.json` — published historical OHLC datasets.
- `data-engine/collector.py` — broader multi-market historical data collector.
- `.github/workflows/refresh-market-data.yml` — scheduled/manual market-data refresh.
- `.github/workflows/validate-terminal.yml` — automated checks on repository changes.
