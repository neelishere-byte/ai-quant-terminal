#!/usr/bin/env python3
"""Walk-forward and deterministic Monte Carlo research diagnostics.

Uses the same causal EMA/ATR engine as the baseline. Results are research
statistics only; bootstrapping assumes observed trade returns are resampleable.
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import random
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENGINE_PATH = ROOT / "backtest-engine" / "multi_market_backtest.py"
SPEC = importlib.util.spec_from_file_location("aqt_engine", ENGINE_PATH)
ENGINE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(ENGINE)
DEFAULT_DATA = ROOT / "data" / "market-data.json"
DEFAULT_OUTPUT = ROOT / "reports" / "walk-forward-monte-carlo.json"


def walk_forward(candles, cfg):
    n = len(candles)
    # Three chronological, non-overlapping test windows with expanding history.
    boundaries = [int(n * 0.55), int(n * 0.70), int(n * 0.85), n]
    windows = []
    for number, (start, end) in enumerate(zip(boundaries[:-1], boundaries[1:]), 1):
        if end - start < 30:
            continue
        result = ENGINE.run_slice(candles, start, end, cfg)
        windows.append({
            "window": number,
            "train_bars_available": start,
            "test_start": candles[start]["date"],
            "test_end": candles[end - 1]["date"],
            "test_bars": end - start,
            "metrics": result["metrics"],
            "trades": result["trades"],
        })
    return windows


def monte_carlo(trades, capital, paths=500, seed=20261208):
    returns = [float(t["return_pct_on_equity_at_entry"]) / 100.0 for t in trades]
    if not returns:
        return {"status": "INSUFFICIENT_TRADES", "trades_sampled": 0, "paths": paths}
    rng = random.Random(seed)
    terminal, drawdowns = [], []
    for _ in range(paths):
        equity = peak = capital
        max_dd = 0.0
        for _ in range(len(returns)):
            equity *= max(0.0, 1.0 + rng.choice(returns))
            peak = max(peak, equity)
            if peak:
                max_dd = min(max_dd, (equity / peak - 1.0) * 100.0)
        terminal.append(equity)
        drawdowns.append(max_dd)
    terminal.sort()
    drawdowns.sort()
    def percentile(values, p):
        return round(values[min(len(values) - 1, int((len(values) - 1) * p))], 3)
    return {
        "status": "COMPLETED",
        "paths": paths,
        "seed": seed,
        "trades_per_path": len(returns),
        "terminal_equity_median": round(percentile(terminal, 0.50), 2),
        "terminal_equity_p05": round(percentile(terminal, 0.05), 2),
        "terminal_equity_p95": round(percentile(terminal, 0.95), 2),
        "max_drawdown_median_pct": percentile(drawdowns, 0.50),
        "max_drawdown_p95_pct": percentile(drawdowns, 0.95),
        "method": "bootstrap with replacement of observed OOS per-trade equity returns",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--capital", type=float, default=10000.0)
    parser.add_argument("--risk-pct", type=float, default=0.25)
    parser.add_argument("--fee-bps", type=float, default=5.0)
    parser.add_argument("--slippage-bps", type=float, default=5.0)
    parser.add_argument("--paths", type=int, default=500)
    args = parser.parse_args()
    if args.capital <= 0 or not 1 <= args.paths <= 10000:
        parser.error("capital must be positive and paths must be 1..10000")
    cfg = {"capital": args.capital, "risk_pct": args.risk_pct,
           "fee_bps": args.fee_bps, "slippage_bps": args.slippage_bps,
           "stop_atr": 2.5, "target_atr": 4.0}
    payload = json.loads(args.data.read_text(encoding="utf-8"))
    output = {}
    for key, dataset in sorted(payload.get("markets", {}).items()):
        candles = ENGINE.validate_candles(key, dataset.get("candles"))
        windows = walk_forward(candles, cfg)
        all_trades = [trade for window in windows for trade in window["trades"]]
        output[key] = {
            "ticker": dataset.get("ticker"),
            "status": "COMPLETED" if windows else "SKIPPED",
            "walk_forward_windows": windows,
            "combined_oos_trade_count": len(all_trades),
            "monte_carlo": monte_carlo(all_trades, args.capital, args.paths),
        }
    report = {
        "engine": "AQT Walk-Forward + Monte Carlo v1",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "source_updated_at": payload.get("updated_at"),
        "configuration": {"capital_per_market": args.capital, "risk_pct": args.risk_pct,
                          "fee_bps_per_side": args.fee_bps, "slippage_bps_per_side": args.slippage_bps,
                          "monte_carlo_paths": args.paths},
        "limitations": "Daily OHLC proxy; walk-forward uses fixed parameters, not optimized per window. Monte Carlo resamples observed trade returns and does not model regime change, liquidity shocks or execution uncertainty.",
        "markets": output,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2, allow_nan=False), encoding="utf-8")
    print(f"Walk-forward + Monte Carlo complete: {sum(v['status'] == 'COMPLETED' for v in output.values())}/{len(output)} markets")
    print(f"Report: {args.output}")


if __name__ == "__main__":
    main()
