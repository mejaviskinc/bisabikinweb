import datetime as dt
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from instagram_growth import TZ, audit, queue_reconciliation
import instagram_autopost as autopost


class GrowthTests(unittest.TestCase):
    def test_audit_reports_windows_and_never_claims_a_publisher_cap(self):
        now = dt.datetime(2026, 11, 29, 8, tzinfo=TZ)
        entries = {
            "bbweb-news-today": {"status": "published", "claimed_at": "2026-11-29T00:00:00+00:00", "instagram_media_id": "1234567890"},
            "bbweb-quote-week": {"status": "published", "claimed_at": "2026-11-23T00:00:00+00:00"},
            "bbweb-carousel-month": {"status": "published", "claimed_at": "2026-10-31T00:00:00+00:00"},
            "pending": {"status": "claimed", "claimed_at": "2026-11-29T00:30:00+00:00"},
            "bad": {"status": "published", "claimed_at": "invalid"},
        }
        result = audit(entries, now)
        self.assertEqual(result["total_last_7"], 2)
        self.assertEqual(result["total_last_30"], 3)
        self.assertEqual(result["active_days_last_30"], 3)
        self.assertEqual(result["average_per_day_last_30"], 0.1)
        self.assertEqual(result["today_attempts"], 2)
        self.assertEqual(result["github_published_records"], 4)
        self.assertEqual(result["records_with_meta_media_id"], 1)
        self.assertEqual(result["unknown_timestamp"], 1)
        self.assertFalse(result["enforced"])
        self.assertIn("not a publisher-enforced limit", result["cap_scope"])

    def test_daily_counts_include_claimed_and_published_in_wib(self):
        now = dt.datetime(2026, 11, 29, 8, tzinfo=TZ)
        entries = {
            "published": {"status": "published", "claimed_at": "2026-11-28T18:00:00+00:00"},
            "claimed": {"status": "claimed", "claimed_at": "2026-11-29T00:30:00+00:00"},
            "yesterday": {"status": "published", "claimed_at": "2026-11-28T16:59:00+00:00"},
            "pending": {"status": "pending", "claimed_at": "2026-11-29T00:30:00+00:00"},
        }
        self.assertEqual(autopost.daily_publish_counts(entries, now), {"total": 2, "news": 0, "other": 2})

    def test_queue_reconciliation_is_read_only_and_flags_stale_labels(self):
        items = [
            {"id": "published", "status": "approved", "date": "2026-11-12"},
            {"id": "pending", "status": "approved", "date": "2026-11-13"},
        ]
        entries = {"published": {"status": "published", "claimed_at": "2026-11-10T17:00:00+00:00", "instagram_media_id": "1234567890"}}
        result = queue_reconciliation(items, entries)
        self.assertEqual(result["ledger_published_with_media_id"], 1)
        self.assertEqual(result["stale_approved_labels"], 1)
        self.assertEqual(result["approved_without_ledger"], 1)
        self.assertEqual(result["planned_date_vs_claim_date_mismatches"], 1)

    def test_publisher_does_not_apply_legacy_daily_cap(self):
        now = dt.datetime.now(TZ)
        stamp = dt.datetime.now(dt.timezone.utc).isoformat()
        account_id = "123456789012"
        entries = {f"other-{i}": {"status": "published", "claimed_at": stamp} for i in range(7)}
        env = {"IG_AUTOPUBLISH_ENABLED": "true", "GITHUB_REF": "refs/heads/main",
               "IG_ACCESS_TOKEN": "mock-token", "IG_USER_ID": account_id,
               "GITHUB_TOKEN": "mock-gh", "GITHUB_REPOSITORY": "mejaviskinc/bisabikinweb"}
        item = {"id": "fresh-approved-post", "date": now.date().isoformat(), "slot": "08:00"}
        with patch.dict(os.environ, env, clear=True), \
             patch.object(autopost, "meta", return_value={"id": account_id, "username": "bisabikinweb.id"}), \
             patch.object(autopost, "github_state", return_value=({"entries": entries}, "sha0")), \
             patch.object(autopost, "write_state") as write, \
             patch.object(autopost, "create_media_container", return_value="container123") as create, \
             patch.object(autopost, "wait_for_media"), \
             patch.object(autopost, "meta", side_effect=[
                 {"id": account_id, "username": "bisabikinweb.id"},
                 {"id": "9988776655"}
             ]):
            autopost.live_publish(item)
            self.assertEqual(create.call_count, 1)
            self.assertEqual(write.call_count, 2)

    def test_duplicate_claim_stops_before_creating_media(self):
        now = dt.datetime.now(TZ)
        account_id = "123456789012"
        env = {"IG_AUTOPUBLISH_ENABLED": "true", "GITHUB_REF": "refs/heads/main",
               "IG_ACCESS_TOKEN": "mock-token", "IG_USER_ID": account_id,
               "GITHUB_TOKEN": "mock-gh", "GITHUB_REPOSITORY": "mejaviskinc/bisabikinweb"}
        entries = {"already-used": {"status": "claimed", "claimed_at": now.isoformat()}}
        item = {"id": "already-used", "date": now.date().isoformat(), "slot": "08:00"}
        with patch.dict(os.environ, env, clear=True), \
             patch.object(autopost, "meta", return_value={"id": account_id, "username": "bisabikinweb.id"}), \
             patch.object(autopost, "github_state", return_value=({"entries": entries}, "sha0")), \
             patch.object(autopost, "write_state") as write, \
             patch.object(autopost, "create_media_container") as create:
            with self.assertRaisesRegex(autopost.SafeStop, "pernah diklaim"):
                autopost.live_publish(item)
            write.assert_not_called()
            create.assert_not_called()


if __name__ == "__main__":
    unittest.main()
