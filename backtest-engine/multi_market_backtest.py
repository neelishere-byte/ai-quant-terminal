#!/usr/bin/env python3
"""Deterministic multi-market daily OHLC research backtest.

Long-only EMA(20/50) trend-breakout candidate. Signals are evaluated on a
completed candle and filled at the next candle open. Stop is checked before
target when both are touched in one daily candle (conservative ordering).
This is a research baseline, not a broker execution simulator.
"""
from __future__ import annotations

import argparse
import csv
import json
import math
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATA = ROOT / "data" / "market-data.json"
DEFAULT_OUTPUT = ROOT / "reports" / "multi-market-backtest.json"


def ema(values: list[float], period: int) -> list[float]:
    out = [math.nan] * len(values)
    if len(values) < period:
        return out
    seed = sum(values[:period]) / period
    out[period - 1] = seed
    alpha = 2.0 / (period + 1)
    for i in range(period, len(values)):
        out[i] = values[i] * alpha + out[i - 1] * (1.0 - alpha)
    return out


def atr(candles: list[dict[str, Any]], period: int = 14) -> list[float]:
    tr: list[float] = []
    for i, c in enumerate(candles):
        high, low = float(c["high"]), float(c["low"])
        prev_close = float(candles[i - 1]["close"]) if i else float(c["close"])
        tr.append(max(high - low, abs(high - prev_close), abs(low - prev_close)))
    out = [math.nan] * len(tr)
    if len(tr) >= period:
        out[period - 1] = sum(tr[:period]) / period
        for i in range(period, len(tr)):
            out[i] = (out[i - 1] * (period - 1) + tr[i]) / period
    return out


def metrics(equity: float, curve: list[float], trades: list[dict[str, Any]]) -> dict[str, Any]:
    wins = [t for t in trades if t["net_pnl"] > 0]
    losses = [t for t in trades if t["net_pnl"] < 0]
    gross_profit = sum(t["net_pnl"] for t in wins)
    gross_loss = abs(sum(t["net_pnl"] for t in losses))
    peak = curve[0] if curve else equity
    max_dd = 0.0
    for value in curve:
        peak = max(peak, value)
        if peak:
            max_dd = min(max_dd, (value / peak - 1.0) * 100.0)
    return {
        "starting_equity": round(curve[0], 2) if curve else round(equity, 2),
        "ending_equity": round(equity, 2),
        "net_return_pct": round((equity / (curve[0] if curve else equity) - 1) * 100, 3),
        "closed_trades": len(trades),
        "wins": len(wins),
        "losses": len(losses),
        "win_rate_pct": round(len(wins) / len(trades) * 100, 2) if trades else 0.0,
        "profit_factor": round(gross_profit / gross_loss, 3) if gross_loss else (None if gross_profit == 0 else "inf"),
        "max_drawdown_pct": round(max_dd, 3),
        "gross_profit": round(gross_profit, 2),
        "gross_loss": round(gross_loss, 2),
    }


def run_slice(candles: list[dict[str, Any]], start: int, end: int, cfg: dict[str, float]) -> dict[str, Any]:
    closes = [float(c["close"]) for c in candles]
    fast, slow, ranges = ema(closes, 20), ema(closes, 50), atr(candles, 14)
    equity = cfg["capital"]
    curve = [equity]
    trades: list[dict[str, Any]] = []
    position = None
    fee_rate = cfg["fee_bps"] / 10000.0
    slip_rate = cfg["slippage_bps"] / 10000.0

    def close_position(c: dict[str, Any], raw_exit: float, reason: str) -> None:
        nonlocal equity, position
        fill = raw_exit - abs(raw_exit) * slip_rate
        gross = (fill - position["entry"]) * position["units"]
        exit_fee = abs(fill) * position["units"] * fee_rate
        net = gross - exit_fee - position["entry_fee"]
        equity += net
        trades.append({
            "entry_date": position["entry_date"], "exit_date": c["date"],
            "entry": round(position["entry"], 6), "exit": round(fill, 6),
            "units": round(position["units"], 8), "reason": reason,
            "gross_pnl": round(gross, 2),
            "fees": round(position["entry_fee"] + exit_fee, 2),
            "net_pnl": round(net, 2),
            "return_pct_on_equity_at_entry": round(net / position["equity_at_entry"] * 100, 3)
        })
        position = None

    for i in range(max(start, 50), end):
        c = candles[i]
        # Prior completed candle drives today's open entry. Check today's range
        # immediately after entry so same-session stop/target events are not skipped.
        if position is None and i > 50 and i - 1 >= start:
            prev = i - 1
            crossed_up = closes[prev] > slow[prev] and closes[prev - 1] <= slow[prev - 1]
            trend_ok = fast[prev] > slow[prev] and closes[prev] > fast[prev]
            vol = ranges[prev]
            if crossed_up and trend_ok and math.isfinite(vol) and vol > 0:
                raw_entry = float(c["open"])
                entry = raw_entry + abs(raw_entry) * slip_rate
                stop_distance = cfg["stop_atr"] * vol
                risk_cash = equity * cfg["risk_pct"] / 100.0
                units_by_risk = risk_cash / stop_distance
                units_by_cash = equity / (max(abs(entry), 1e-9) * (1.0 + fee_rate))
                units = min(units_by_risk, units_by_cash)
                if units > 0 and math.isfinite(units):
                    position = {
                        "entry": entry, "entry_date": c["date"], "units": units,
                        "stop": entry - stop_distance,
                        "target": entry + cfg["target_atr"] * vol,
                        "entry_fee": abs(entry) * units * fee_rate, "equity_at_entry": equity
                    }

        if position is not None:
            day_open, day_low, day_high = float(c["open"]), float(c["low"]), float(c["high"])
            exit_price, reason = None, None
            # Stop gap is filled at the worse open; stop wins if both barriers are touched.
            if day_open <= position["stop"]:
                exit_price, reason = day_open, "stop_gap"
            elif day_open >= position["target"]:
                exit_price, reason = position["target"], "target_gap"
            elif day_low <= position["stop"]:
                exit_price, reason = position["stop"], "stop"
            elif day_high >= position["target"]:
                exit_price, reason = position["target"], "target"
            elif closes[i] < fast[i]:
                exit_price, reason = closes[i], "trend_exit"
            if exit_price is not None:
                close_position(c, exit_price, reason)

        # Daily mark-to-market equity includes estimated exit costs.
        if position is None:
            curve.append(equity)
        else:
            mark = closes[i] - abs(closes[i]) * slip_rate
            unrealized = (mark - position["entry"]) * position["units"]
            estimated_exit_fee = abs(mark) * position["units"] * fee_rate
            curve.append(equity + unrealized - estimated_exit_fee - position["entry_fee"])

    if position is not None:
        c = candles[end - 1]
        close_position(c, float(c["close"]), "period_end")
        curve[-1] = equity
    return {"metrics": metrics(equity, curve, trades), "trades": trades}


def validate_candles(name: str, candles: Any) -> list[dict[str, Any]]:
    if not isinstance(candles, list) or len(candles) < 100:
        raise ValueError(f"{name}: at least 100 candles are required")
    previous = ""
    for row in candles:
        day = row.get("date")
        if not isinstance(day, str) or day <= previous:
            raise ValueError(f"{name}: dates must be strings in strictly increasing order")
        values = [float(row[k]) for k in ("open", "high", "low", "close")]
        if not all(math.isfinite(v) for v in values):
            raise ValueError(f"{name}: non-finite OHLC value")
        if row["high"] < max(row["open"], row["close"], row["low"]):
            raise ValueError(f"{name}: invalid high")
        if row["low"] > min(row["open"], row["close"], row["high"]):
            raise ValueError(f"{name}: invalid low")
        previous = day
    return candles


def run(data_path: Path, output_path: Path, cfg: dict[str, float]) -> dict[str, Any]:
    payload = json.loads(data_path.read_text(encoding="utf-8"))
    markets = payload.get("markets", {})
    results = {}
    for key, dataset in sorted(markets.items()):
        candles = validate_candles(key, dataset.get("candles"))
        split = int(len(candles) * 0.70)
        if split < 60 or len(candles) - split < 30:
            results[key] = {"ticker": dataset.get("ticker"), "status": "SKIPPED", "reason": "insufficient train/test bars"}
            continue
        train = run_slice(candles, 50, split, cfg)
        test = run_slice(candles, split, len(candles), cfg)
        results[key] = {
            "ticker": dataset.get("ticker"),
            "status": "COMPLETED",
            "candles": len(candles),
            "date_range": [candles[0]["date"], candles[-1]["date"]],
            "split": {"train_bars": split, "test_bars": len(candles) - split,
                      "train_start": candles[0]["date"], "test_start": candles[split]["date"]},
            "train": train["metrics"],
            "out_of_sample": test["metrics"],
            "oos_trades": test["trades"]
        }
    report = {
        "engine": "AQT Multi-Market Baseline v1",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "source_updated_at": payload.get("updated_at"),
        "strategy": "Long-only EMA20/EMA50 breakout; next-open entry; ATR14 stop 2.5x; target 4x ATR",
        "methodology": {
            "split": "chronological 70/30; indicators are causal; OOS starts after training window",
            "capital_per_market": cfg["capital"], "risk_pct_per_trade": cfg["risk_pct"],
            "fee_bps_per_side": cfg["fee_bps"], "slippage_bps_per_side": cfg["slippage_bps"],
            "cash_leverage_cap": "1x notional; no leverage",
            "intrabar_rule": "stop checked before target if both touched",
            "limitations": "daily OHLC proxy; no dividends, borrow, funding, contract multipliers, market-specific tick sizes or broker execution"
        },
        "markets": results
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(report, indent=2, allow_nan=False), encoding="utf-8")
    print(f"Completed {sum(v.get('status') == 'COMPLETED' for v in results.values())}/{len(results)} markets")
    for key, value in results.items():
        if value.get("status") == "COMPLETED":
            m = value["out_of_sample"]
            print(f"{key:16} OOS {m['net_return_pct']:>7}% | trades {m['closed_trades']:>4} | WR {m['win_rate_pct']:>5}% | PF {m['profit_factor']} | DD {m['max_drawdown_pct']}%")
        else:
            print(f"{key:16} {value.get('status')}: {value.get('reason')}")
    print(f"Report: {output_path}")
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--capital", type=float, default=10000.0)
    parser.add_argument("--risk-pct", type=float, default=0.25)
    parser.add_argument("--fee-bps", type=float, default=5.0)
    parser.add_argument("--slippage-bps", type=float, default=5.0)
    args = parser.parse_args()
    if args.capital <= 0 or not 0 < args.risk_pct <= 1 or args.fee_bps < 0 or args.slippage_bps < 0:
        parser.error("invalid capital, risk, fee or slippage settings")
    cfg = {"capital": args.capital, "risk_pct": args.risk_pct,
           "fee_bps": args.fee_bps, "slippage_bps": args.slippage_bps,
           "stop_atr": 2.5, "target_atr": 4.0}
    run(args.data, args.output, cfg)


if __name__ == "__main__":
    main()
