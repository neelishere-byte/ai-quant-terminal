import csv
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

MODULE_PATH = Path(__file__).resolve().parents[1] / "data-engine" / "publish_market_data.py"
SPEC = importlib.util.spec_from_file_location("publisher", MODULE_PATH)
PUBLISHER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PUBLISHER)


class PublisherTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        root = Path(self.temp.name)
        self.data_dir = root / "historical_data"
        self.data_dir.mkdir()
        self.output = root / "data" / "market-data.json"
        self.output.parent.mkdir()
        self.output.write_text(json.dumps({
            "updated_at": "old",
            "markets": {"existing": {"ticker": "OLD", "candles": [{"date": "2020-01-01"}]}}
        }), encoding="utf-8")
        self.report_path = self.data_dir / "collection_report.json"
        self.report_path.write_text(json.dumps({
            "requested_symbols": 2,
            "results": [
                {"symbol": "GC=F", "status": "SUCCESS", "file": "GC_F.csv"},
                {"symbol": "BAD", "status": "FAILED", "error": "provider unavailable"}
            ]
        }), encoding="utf-8")
        with patch.object(PUBLISHER, "DATA_DIR", self.data_dir), patch.object(PUBLISHER, "OUTPUT", self.output):
            pass

    def tearDown(self):
        self.temp.cleanup()

    def run_publish(self):
        with patch.object(PUBLISHER, "DATA_DIR", self.data_dir), patch.object(PUBLISHER, "OUTPUT", self.output):
            PUBLISHER.main()

    def write_csv(self, dates):
        path = self.data_dir / "GC_F.csv"
        with path.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=["Date", "Open", "High", "Low", "Close"])
            writer.writeheader()
            for day in dates:
                writer.writerow({"Date": day, "Open": 10, "High": 12, "Low": 9, "Close": 11})
        return path

    def test_imports_valid_rows_and_preserves_existing_market(self):
        from datetime import date, timedelta
        start = date(2020, 1, 1)
        self.write_csv([(start + timedelta(days=i)).isoformat() for i in range(120)])
        self.run_publish()
        payload = json.loads(self.output.read_text(encoding="utf-8"))
        self.assertIn("existing", payload["markets"])
        self.assertEqual(len(payload["markets"]["gold_futures"]["candles"]), 120)
        self.assertEqual(payload["collection_summary"]["imported_this_run"], 1)
        self.assertEqual(payload["collection_summary"]["failed_or_rejected_this_run"], 1)

    def test_rejects_invalid_calendar_dates(self):
        self.write_csv(["2020-02-30"] * 120)
        with self.assertRaises(SystemExit):
            self.run_publish()
        payload = json.loads(self.output.read_text(encoding="utf-8"))
        self.assertEqual(payload["updated_at"], "old")
        self.assertNotIn("gold_futures", payload["markets"])

    def test_rejects_duplicate_dates(self):
        self.write_csv(["2020-01-01"] * 120)
        with self.assertRaises(SystemExit):
            self.run_publish()


if __name__ == "__main__":
    unittest.main()
