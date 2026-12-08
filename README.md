# AI Quant Terminal 3.0

**Multi-market research dashboard · Historical backtesting · Paper trading only · Live orders disabled**

Live site: https://neelishere-byte.github.io/ai-quant-terminal/

## Product status

The deployed V1 is a research and paper-trading application. It is not a broker-connected trading bot and it does not place real orders. The home screen is intentionally compact: each of the six module cards opens its own workspace, and **Back to Dashboard** returns home.

## Workspaces

1. **Market Dashboard** — published historical OHLC data, market/category selection, charts and watchlist.
2. **AI Research Center** — research and forward-demo workspace.
3. **Performance & Results** — backtest and research result summaries.
4. **Strategy Lab** — CSV backtests, multi-market out-of-sample tests, walk-forward robustness and Monte Carlo research.
5. **Forward Demo Bot** — prospective paper-test tracking; no broker connection.
6. **Paper Trading** — virtual orders, positions, stop-loss/take-profit and risk controls. Account state is stored locally in the browser.

## Published historical data

The current public bundle is `data/market-data.json`. It contains five daily OHLC datasets (the counts below are the latest verified baseline; the collector may update them):

| Dataset | Yahoo Finance symbol | Baseline candles |
|---|---|---:|
| Gold futures | `GC=F` | 2,514 |
| Silver futures | `SI=F` | 2,513 |
| Crude oil futures | `CL=F` | 2,514 |
| NIFTY 50 | `^NSEI` | 2,466 |
| Bitcoin | `BTC-USD` | 3,652 |

This is historical daily data, not streaming prices or tick-level data. The source is Yahoo Finance via `yfinance`; availability, adjustments, delays and history length are controlled by that provider.

### Broader collection pipeline

`data-engine/collector.py` is configured to request up to ten years of daily history for 31 symbols across Indian and US equities, forex, crypto, metals, energy and indices. Configuration does not mean every symbol has already been downloaded or published. The current published dashboard bundle remains the five datasets listed above until a collection run succeeds.

Run **Global historical research data collection** from the repository's GitHub Actions tab (or wait for its weekly Sunday schedule, 02:45 UTC). The workflow downloads history, validates OHLC rows, publishes valid CSV datasets into `data/market-data.json`, commits changes, and uploads the collection report and source files as an artifact. Failed or invalid symbols must not be treated as available dashboard data.

## Research methodology and limitations

- Multi-market backtests use a chronological 70/30 train/test split and account for configured fees and slippage.
- The robustness report evaluates three sequential out-of-sample windows with fixed parameters and a deterministic 500-path bootstrap Monte Carlo resampling of observed OOS trade returns.
- Monte Carlo resampling is a scenario analysis, not a forecast; it does not preserve all time-series dependence or model every market regime.
- Position sizing uses generic units. It is **not** a broker contract-sizing or futures-margin model. Contract multipliers, exchange margin, financing, dividends, market-specific trading calendars and actual execution rules are not fully modeled.
- Historical performance is not a promise of future results. Backtests can be affected by data quality, survivorship, look-ahead, costs and execution assumptions.

## Validation and deployment

The **Validate AI Quant Terminal** GitHub Actions workflow checks:
- Python collector, multi-market backtest and robustness-engine tests.
- Inline JavaScript syntax and research/data integration script compilation.
- Published market-data JSON structure and OHLC consistency.
- Out-of-sample backtest and walk-forward/Monte Carlo report generation.
- Dashboard workspace navigation, critical controls and the demo-only safety guard.

GitHub Pages deploys the static site. The latest known successful validation and Pages deployment are recorded in the repository's **Actions** tab; always check the newest run for current status.

## Run locally

This is a static web application. From the repository root:

```bash
python -m http.server 8000
```

Open http://localhost:8000/ in a browser.

## Safety

- **Live trading is disabled.** No real broker orders are placed.
- Paper trading is simulated; browser-local account state can be lost when browser storage is cleared or another browser/device is used.
- Research outputs are educational experiments, not investment advice or guaranteed returns.

## Repository layout

- `index.html` — dashboard, workspaces and browser-side research/paper interface.
- `data/market-data.json` — published historical OHLC datasets.
- `data-engine/collector.py` — broader multi-market history collector.
- `data-engine/publish_market_data.py` — validates and publishes collected datasets.
- `backtest-engine/multi_market_backtest.py` — multi-market chronological backtest.
- `research-engine/robustness_research.py` — walk-forward and Monte Carlo robustness research.
- `.github/workflows/global-history-collection.yml` — scheduled/manual data collection and publishing.
- `.github/workflows/validate-terminal.yml` — automated validation.
