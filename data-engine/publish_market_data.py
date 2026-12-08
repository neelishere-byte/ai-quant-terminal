#!/usr/bin/env python3
"""Merge validated collector CSVs into the dashboard's published market schema."""
import json
import math
from datetime import datetime, timezone, date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "historical_data"
OUTPUT = ROOT / "data" / "market-data.json"

ALIASES = {
    "GC=F": "gold_futures", "SI=F": "silver_futures",
    "CL=F": "crude_oil", "^NSEI": "nifty50", "BTC-USD": "bitcoin",
}


def main():
    report_path = DATA_DIR / "collection_report.json"
    if not report_path.exists():
        raise SystemExit("Collection report missing; run collector first")
    report = json.loads(report_path.read_text(encoding="utf-8"))
    if report.get("requested_symbols", 0) < 1:
        raise SystemExit("No requested symbols in collection report")
    existing = json.loads(OUTPUT.read_text(encoding="utf-8")) if OUTPUT.exists() else {"markets": {}}
    markets = existing.get("markets", {})
    imported, failed = [], []
    for item in report.get("results", []):
        ticker = item.get("symbol", "")
        if item.get("status") != "SUCCESS":
            failed.append(ticker)
            continue
        path = ROOT / item["file"]
        rows = []
        with path.open(encoding="utf-8") as handle:
            import csv
            for row in csv.DictReader(handle):
                day = row.get("Date") or row.get("Datetime") or row.get("index")
                if not day:
                    continue
                try:
                    normalized_day = str(day)[:10]
                    date.fromisoformat(normalized_day)
                    values = {k.lower(): float(row[k]) for k in ("Open", "High", "Low", "Close")}
                except (KeyError, TypeError, ValueError):
                    continue
                if not all(math.isfinite(v) for v in values.values()):
                    continue
                if values["high"] < max(values["open"], values["close"], values["low"]):
                    continue
                if values["low"] > min(values["open"], values["close"], values["high"]):
                    continue
                rows.append({"date": normalized_day, **values})
        rows.sort(key=lambda x: x["date"])
        if (len(rows) < 100 or len({x["date"] for x in rows}) != len(rows)
                or any(rows[i]["date"] >= rows[i + 1]["date"] for i in range(len(rows) - 1))):
            failed.append(ticker)
            continue
        key = ALIASES.get(ticker, ticker.replace("^", "").replace("=", "_").replace("-", "_").replace(".", "_").lower())
        markets[key] = {"ticker": ticker, "candles": rows, "source": "Yahoo Finance via yfinance", "interval": "1d"}
        imported.append({"ticker": ticker, "key": key, "candles": len(rows), "first": rows[0]["date"], "last": rows[-1]["date"]})
    if not imported:
        raise SystemExit("No valid datasets imported; preserving existing published file")
    payload = {
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "source": "Yahoo Finance via yfinance; daily OHLC; actual history varies by symbol",
        "markets": markets,
        "collection_summary": {
            "requested": report.get("requested_symbols", 0),
            "imported_this_run": len(imported),
            "failed_or_rejected_this_run": len(failed),
            "imported": imported,
            "failed_or_rejected": failed,
        },
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False), encoding="utf-8")
    print(f"Published {len(markets)} total markets; {len(imported)} refreshed, {len(failed)} failed/rejected")
    print("Data source: Yahoo Finance via yfinance; no guarantee of 10 full years for every symbol")


if __name__ == "__main__":
    main()
