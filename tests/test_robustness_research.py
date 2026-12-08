import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / "research-engine" / "robustness_research.py"
SPEC = importlib.util.spec_from_file_location("robustness_research", MODULE_PATH)
RESEARCH = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(RESEARCH)


class RobustnessResearchTests(unittest.TestCase):
    def test_percentile_interpolates(self):
        self.assertEqual(RESEARCH.percentile([0.0, 10.0], 0.5), 5.0)

    def test_monte_carlo_is_deterministic(self):
        trades = [
            {"return_pct_on_equity_at_entry": 1.0},
            {"return_pct_on_equity_at_entry": -0.5},
            {"return_pct_on_equity_at_entry": 0.8},
        ]
        a = RESEARCH.monte_carlo(trades, 10000.0, paths=50, seed=7)
        b = RESEARCH.monte_carlo(trades, 10000.0, paths=50, seed=7)
        self.assertEqual(a, b)
        self.assertEqual(a["paths"], 50)

    def test_monte_carlo_handles_no_trades(self):
        result = RESEARCH.monte_carlo([], 10000.0)
        self.assertEqual(result["status"], "INSUFFICIENT_TRADES")

    def test_walk_forward_windows_are_sequential(self):
        candles = []
        from datetime import date, timedelta
        for i in range(300):
            price = 100 + i * 0.1
            candles.append({
                "date": (date(2020, 1, 1) + timedelta(days=i)).isoformat(),
                "open": price, "high": price + 1, "low": price - 1, "close": price
            })
        cfg = {"capital": 10000.0, "risk_pct": 0.25, "fee_bps": 5.0,
               "slippage_bps": 5.0, "stop_atr": 2.5, "target_atr": 4.0}
        result = RESEARCH.walk_forward(candles, cfg)
        windows = result["windows"]
        self.assertTrue(1 <= len(windows) <= 3)
        for left, right in zip(windows, windows[1:]):
            self.assertLess(left["end"], right["start"])


if __name__ == "__main__":
    unittest.main()
