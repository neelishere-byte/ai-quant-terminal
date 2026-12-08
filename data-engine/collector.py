# AI QUANT TERMINAL
# Historical Market Data Collector v1.1
# Free development / Research only

import json
import math
import os
from datetime import datetime, timezone

import pandas as pd
import yfinance as yf

OUTPUT_DIR = "historical_data"
os.makedirs(OUTPUT_DIR, exist_ok=True)

MARKETS = {
    "INDIA_STOCKS": ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS", "SBIN.NS"],
    "US_STOCKS": ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "TSLA"],
    "FOREX": ["EURUSD=X", "GBPUSD=X", "USDJPY=X", "AUDUSD=X"],
    "CRYPTO": ["BTC-USD", "ETH-USD", "SOL-USD", "XRP-USD"],
    "METALS": ["GC=F", "SI=F", "HG=F"],
    "ENERGY": ["CL=F", "BZ=F", "NG=F"],
    "INDICES": ["^NSEI", "^BSESN", "^GSPC", "^IXIC", "^DJI"],
}


def normalize_columns(df, symbol):
    if isinstance(df.columns, pd.MultiIndex):
        # yfinance has emitted both (Price, Ticker) and (Ticker, Price) layouts.
        for level in range(df.columns.nlevels):
            if symbol in [str(v) for v in df.columns.get_level_values(level)]:
                df = df.xs(symbol, axis=1, level=level, drop_level=True)
                break
        if isinstance(df.columns, pd.MultiIndex):
            df.columns = df.columns.get_level_values(0)
    return df


def validate_data(df):
    required = ["Open", "High", "Low", "Close"]
    missing = [col for col in required if col not in df.columns]
    if missing:
        return False, f"Missing OHLC columns: {missing}"
    if len(df) < 100:
        return False, f"Only {len(df)} candles; minimum is 100"
    if df.index.has_duplicates:
        return False, "Duplicate dates found"
    if not df.index.is_monotonic_increasing:
        return False, "Dates are not strictly increasing"
    values = df[required].apply(pd.to_numeric, errors="coerce")
    if values.isna().any().any():
        return False, "Missing or non-numeric OHLC values"
    if not all(math.isfinite(float(v)) for v in values.to_numpy().ravel()):
        return False, "Non-finite OHLC values"
    invalid = (
        (values["High"] < values[["Open", "Close", "Low"]].max(axis=1))
        | (values["Low"] > values[["Open", "Close", "High"]].min(axis=1))
    )
    if invalid.any():
        return False, f"Invalid OHLC range on {int(invalid.sum())} candle(s)"
    return True, "Data validation passed"


def collect_symbol(symbol, market):
    print(f"\nDownloading: {symbol} [{market}]")
    try:
        df = yf.download(
            symbol, period="10y", interval="1d", auto_adjust=True,
            progress=False, threads=False, timeout=30
        )
        if df is None or df.empty:
            raise RuntimeError("No data returned")
        df = normalize_columns(df.copy(), symbol)
        df.index = pd.to_datetime(df.index, utc=True).tz_convert(None).normalize()
        df = df[~df.index.duplicated(keep="last")].sort_index()
        ok, message = validate_data(df)
        if not ok:
            raise ValueError(message)
        output = df.reset_index()
        output.columns = [str(c) for c in output.columns]
        filename = f"{symbol.replace('^','').replace('=','_').replace('-','_').replace('.','_')}.csv"
        filepath = os.path.join(OUTPUT_DIR, filename)
        output.to_csv(filepath, index=False)
        result = {
            "symbol": symbol, "market": market, "rows": len(output),
            "first_date": str(output.iloc[0, 0]), "last_date": str(output.iloc[-1, 0]),
            "file": filepath, "status": "SUCCESS",
        }
        print("SUCCESS:", result["rows"], "rows saved")
        return result
    except Exception as exc:
        result = {"symbol": symbol, "market": market, "status": "FAILED", "error": repr(exc)}
        print("FAILED:", result["error"])
        return result


def main():
    results = []
    for market, symbols in MARKETS.items():
        print("\n==========", market, "==========")
        for symbol in symbols:
            results.append(collect_symbol(symbol, market))
    successful = [item for item in results if item["status"] == "SUCCESS"]
    failed = [item for item in results if item["status"] != "SUCCESS"]
    report = {
        "created_at": datetime.now(timezone.utc).isoformat(),
        "source": "Yahoo Finance via yfinance",
        "period": "10y requested; actual available history may vary",
        "interval": "1d",
        "requested_symbols": len(results),
        "successful_downloads": len(successful),
        "failed_downloads": len(failed),
        "results": results,
    }
    report_path = os.path.join(OUTPUT_DIR, "collection_report.json")
    with open(report_path, "w", encoding="utf-8") as handle:
        json.dump(report, handle, indent=2)
    print("\n========== FINAL REPORT ==========")
    print(f"Successful: {len(successful)}/{len(results)} | Failed: {len(failed)}")
    print("Report:", report_path)


if __name__ == "__main__":
    main()
