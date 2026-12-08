import unittest

import pandas as pd

from data_engine_collector import validate_data


class CollectorValidationTests(unittest.TestCase):
    def setUp(self):
        dates = pd.date_range("2020-01-01", periods=120, freq="D")
        self.frame = pd.DataFrame(
            {
                "Open": [100.0] * 120,
                "High": [102.0] * 120,
                "Low": [98.0] * 120,
                "Close": [101.0] * 120,
            },
            index=dates,
        )

    def test_accepts_valid_ohlc(self):
        self.assertEqual(validate_data(self.frame)[0], True)

    def test_accepts_negative_futures_prices(self):
        self.frame.loc[self.frame.index[10], ["Open", "High", "Low", "Close"]] = [-2.0, 1.0, -3.0, -1.0]
        self.assertEqual(validate_data(self.frame)[0], True)

    def test_rejects_short_history(self):
        self.assertFalse(validate_data(self.frame.iloc[:99])[0])

    def test_rejects_duplicate_dates(self):
        broken = pd.concat([self.frame, self.frame.iloc[[0]]])
        self.assertFalse(validate_data(broken)[0])

    def test_rejects_invalid_high_low(self):
        self.frame.loc[self.frame.index[5], "High"] = 90.0
        self.assertFalse(validate_data(self.frame)[0])

    def test_rejects_non_finite_values(self):
        self.frame.loc[self.frame.index[5], "Close"] = float("nan")
        self.assertFalse(validate_data(self.frame)[0])


if __name__ == "__main__":
    unittest.main()
