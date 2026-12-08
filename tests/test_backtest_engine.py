import importlib.util
import unittest
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / "backtest-engine" / "multi_market_backtest.py"
SPEC = importlib.util.spec_from_file_location("multi_market_backtest", MODULE_PATH)
ENGINE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(ENGINE)


class BacktestEngineTests(unittest.TestCase):
    def candles(self, prices):
        rows = []
        for i, price in enumerate(prices):
            rows.append({
                "date": (date(2020, 1, 1) + timedelta(days=i)).isoformat(),
                "open": price, "high": price + 1,
                "low": price - 1, "close": price
            })
        return rows

    def test_ema_has_warmup_and_correct_seed(self):
        result = ENGINE.ema([1.0, 2.0, 3.0, 4.0], 3)
        self.assertTrue(result[0] != result[0])  # NaN warm-up
        self.assertAlmostEqual(result[2], 2.0)
        self.assertAlmostEqual(result[3], 3.0)

    def test_atr_is_positive_for_valid_range(self):
        rows = self.candles([100.0 + i for i in range(20)])
        result = ENGINE.atr(rows, 14)
        self.assertGreater(result[-1], 0)

    def test_accepts_zero_and_negative_futures_ohlc(self):
        rows = self.candles([2.0] * 100)
        rows[50] = {"date": rows[50]["date"], "open": -2.0, "high": 1.0, "low": -3.0, "close": -1.0}
        self.assertEqual(len(ENGINE.validate_candles("energy", rows)), 100)

    def test_rejects_duplicate_or_unsorted_dates(self):
        rows = self.candles([100.0] * 100)
        rows[20]["date"] = rows[19]["date"]
        with self.assertRaises(ValueError):
            ENGINE.validate_candles("test", rows)

    def test_rejects_non_finite_ohlc(self):
        rows = self.candles([100.0] * 100)
        rows[40]["close"] = float("nan")
        with self.assertRaises(ValueError):
            ENGINE.validate_candles("test", rows)

    def test_metrics_reports_drawdown_and_profit_factor(self):
        trades = [
            {"net_pnl": 10.0},
            {"net_pnl": -5.0},
        ]
        result = ENGINE.metrics(10005.0, [10000.0, 10010.0, 10005.0], trades)
        self.assertEqual(result["closed_trades"], 2)
        self.assertEqual(result["profit_factor"], 2.0)
        self.assertAlmostEqual(result["max_drawdown_pct"], -0.05)


if __name__ == "__main__":
    unittest.main()
