#!/usr/bin/env python3
"""Fixed-parameter walk-forward and deterministic trade-bootstrap research."""
from __future__ import annotations

import importlib.util
import json
import random
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENGINE_PATH = ROOT / "backtest-engine" / "multi_market_backtest.py"
DATA_PATH = ROOT / "data" / "market-data.json"
OUTPUT_PATH = ROOT / "reports" / "robustness-research.json"

spec = importlib.util.spec_from_file_location("aqt_backtest", ENGINE_PATH)
engine = importlib.util.module_from_spec(spec)
spec.loader.exec_module(engine)


def percentile(values: list[float], p: float) -> float | None:
    if not values:
        return None
    ordered = sorted(values)
    position = (len(ordered) - 1) * p
    low = int(position)
    high = min(low + 1, len(ordered) - 1)
    weight = position - low
    return round(ordered[low] * (1 - weight) + ordered[high] * weight, 3)


def walk_forward(candles: list[dict], cfg: dict) -> dict:
    # Three sequential, non-overlapping test windows after the initial 70% history.
    test_start = int(len(candles) * 0.70)
    remaining = len(candles) - test_start
    windows = []
    for n in range(3):
        start = test_start + (remaining * n) // 3
        end = test_start + (remaining * (n + 1)) // 3
        if end - start < 10:
            continue
        result = engine.run_slice(candles, start, end, cfg)
        windows.append({
            "window": n + 1,
            "start": candles[start]["date"],
            "end": candles[end - 1]["date"],
            "metrics": result["metrics"],
            "trades": result["trades"],
        })
    returns = [w["metrics"]["net_return_pct"] for w in windows]
    return {
        "method": "three sequential fixed-parameter OOS windows; no parameter fitting",
        "windows": windows,
        "positive_windows": sum(v > 0 for v in returns),
        "window_count": len(windows),
        "return_range_pct": [min(returns), max(returns)] if returns else None,
    }


def monte_carlo(trades: list[dict], starting_equity: float, paths: int = 500, seed: int = 20261208) -> dict:
    if not trades:
        return {"status": "INSUFFICIENT_TRADES", "paths": paths, "trades_available": 0}
    outcomes = [float(t["return_pct_on_equity_at_entry"]) / 100.0 for t in trades]
    rng = random.Random(seed)
    finals, drawdowns = [], []
    for _ in range(paths):
        equity = starting_equity
        peak = equity
        max_dd = 0.0
        for _ in outcomes:
            equity *= max(0.0, 1.0 + rng.choice(outcomes))
            peak = max(peak, equity)
            if peak > 0:
                max_dd = min(max_dd, (equity / peak - 1.0) * 100.0)
        finals.append((equity / starting_equity - 1.0) * 100.0)
        drawdowns.append(max_dd)
    return {
        "status": "COMPLETED",
        "method": "bootstrap resampling of observed OOS trade percentage returns; sequence dependence is not modeled",
        "paths": paths,
        "seed": seed,
        "trades_available": len(trades),
        "net_return_pct_p05_p50_p95": [percentile(finals, p) for p in (0.05, 0.50, 0.95)],
        "max_drawdown_pct_p05_p50_p95": [percentile(drawdowns, p) for p in (0.05, 0.50, 0.95)],
        "profitable_path_pct": round(sum(v > 0 for v in finals) / paths * 100, 2),
    }


def main() -> None:
    payload = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    cfg = {"capital": 10000.0, "risk_pct": 0.25, "fee_bps": 5.0,
           "slippage_bps": 5.0, "stop_atr": 2.5, "target_atr": 4.0}
    results = {}
    for name, dataset in sorted(payload.get("markets", {}).items()):
        candles = engine.validate_candles(name, dataset.get("candles"))
        if len(candles) < 150:
            results[name] = {"status": "SKIPPED", "reason": "at least 150 candles required"}
            continue
        split = int(len(candles) * 0.70)
        oos = engine.run_slice(candles, split, len(candles), cfg)
        results[name] = {
            "status": "COMPLETED",
            "walk_forward": walk_forward(candles, cfg),
            "monte_carlo": monte_carlo(oos["trades"], cfg["capital"]),
        }
    report = {
        "engine": "AQT Robustness Research v1",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "data_updated_at": payload.get("updated_at"),
        "markets": results,
        "limitations": [
            "Fixed strategy parameters; this is robustness analysis, not proof of future performance.",
            "Monte Carlo resamples observed OOS trade returns and does not model serial dependence or changing regimes.",
            "Daily OHLC proxy; market-specific contract multipliers, financing, dividends and execution rules are not modeled.",
            "Markets are analyzed independently; no shared portfolio capital or cross-asset correlation constraint."
        ],
    }
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(report, indent=2, allow_nan=False), encoding="utf-8")
    print(f"Robustness research complete: {sum(v.get('status') == 'COMPLETED' for v in results.values())}/{len(results)} markets")
    for name, result in results.items():
        if result.get("status") == "COMPLETED":
            wf = result["walk_forward"]
            mc = result["monte_carlo"]
            print(f"{name:16} WF positive {wf['positive_windows']}/{wf['window_count']} | MC profitable paths {mc.get('profitable_path_pct', 'n/a')}%")
    print(f"Report: {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
