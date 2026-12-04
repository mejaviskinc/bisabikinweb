import datetime as dt
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
from zoneinfo import ZoneInfo
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from instagram_growth import TZ, audit, queue_reconciliation
import instagram_autopost as autopost

class GrowthTests(unittest.TestCase):
    def test_audit_cap_and_claims(self):
        now=dt.datetime(2026,11,27,18,tzinfo=TZ)
        entries={str(i):{"status":"published","claimed_at":"2026-11-27T02:00:00+00:00"} for i in range(6)}
        entries["pending"]={"status":"claimed","claimed_at":"2026-11-27T02:00:00+00:00"}
        entries["bad"]={"status":"published","claimed_at":"invalid"}
        result=audit(entries,now)
        self.assertEqual(result["today"],6)
        self.assertEqual(result["remaining_target"],0)
        self.assertEqual(result["unknown_timestamp"],1)
        self.assertTrue(result["enforced"])
        self.assertEqual(result["cap_scope"],"shared live_publish gate; legacy high-frequency quote/carousel/recovery schedules are manual-only during this experiment")
        self.assertEqual(result["publisher_daily_cap"],5)
        self.assertEqual(result["publisher_daily_news_cap"],2)
        self.assertEqual(result["publisher_daily_other_cap"],3)
        self.assertEqual(result["today_attempts"],7)


    def test_audit_reports_seven_and_thirty_day_windows(self):
        now=dt.datetime(2026,11,29,8,tzinfo=TZ)
        entries={
            "news-today":{"status":"published","claimed_at":"2026-11-29T00:00:00+00:00"},
            "quote-week":{"status":"published","claimed_at":"2026-11-23T00:00:00+00:00"},
            "carousel-month":{"status":"published","claimed_at":"2026-10-31T00:00:00+00:00"},
            "pending":{"status":"claimed","claimed_at":"2026-11-29T00:30:00+00:00"},
        }
        result=audit(entries,now)
        self.assertEqual(result["total_last_7"],2)
        self.assertEqual(result["total_last_30"],3)
        self.assertEqual(result["active_days_last_30"],3)
        self.assertEqual(result["average_per_day_last_30"],0.1)
        self.assertEqual(result["today_attempts"],2)
        self.assertEqual(result["remaining_target"],3)
        self.assertEqual(result["github_published_records"],3)
        self.assertEqual(result["records_with_meta_media_id"],0)
        self.assertEqual(result["unique_meta_media_ids"],0)
        self.assertEqual(result["duplicate_meta_media_ids"],0)
        self.assertEqual(result["timestamp_basis_counts"],{"claimed_at":3})

    def test_daily_cap_counts_claims_and_published_attempts_in_wib(self):
        now=dt.datetime(2026,11,29,8,tzinfo=TZ)
        entries={
            "published":{"status":"published","claimed_at":"2026-11-28T18:00:00+00:00"},
            "claimed":{"status":"claimed","claimed_at":"2026-11-29T00:30:00+00:00"},
            "yesterday":{"status":"published","claimed_at":"2026-11-28T16:59:00+00:00"},
            "pending":{"status":"pending","claimed_at":"2026-11-29T00:30:00+00:00"},
        }
        self.assertEqual(autopost.daily_publish_attempts(entries,now),2)




    def test_queue_reconciliation_flags_stale_approved_labels_and_date_mismatch(self):
        items=[
            {"id":"published","status":"approved","date":"2026-11-12"},
            {"id":"pending","status":"approved","date":"2026-11-13"},
        ]
        entries={
            "published":{"status":"published","claimed_at":"2026-11-10T17:00:00+00:00","instagram_media_id":"1234567890"}
        }
        result=queue_reconciliation(items,entries)
        self.assertEqual(result["queue_items"],2)
        self.assertEqual(result["ledger_published_with_media_id"],1)
        self.assertEqual(result["stale_approved_labels"],1)
        self.assertEqual(result["approved_without_ledger"],1)
        self.assertEqual(result["planned_date_vs_claim_date_mismatches"],1)

    def test_reserved_news_and_non_news_capacity_blocks_before_claim(self):
        now=dt.datetime.now(TZ)
        stamp=dt.datetime.now(dt.timezone.utc).isoformat()
        account_id="123456789012"
        env={"IG_AUTOPUBLISH_ENABLED":"true","GITHUB_REF":"refs/heads/main",
             "IG_ACCESS_TOKEN":"mock-token","IG_USER_ID":account_id,
             "GITHUB_TOKEN":"mock-gh","GITHUB_REPOSITORY":"mejaviskinc/bisabikinweb"}
        cases=[
            ({f"other-{i}":{"status":"published","claimed_at":stamp} for i in range(3)},
             "fresh-other-post","Non-news daily share used"),
            ({f"bbweb-news-{i}":{"status":"published","claimed_at":stamp} for i in range(2)},
             "bbweb-news-new","Daily news reservation already used"),
        ]
        for entries,item_id,error in cases:
            with self.subTest(item_id=item_id), \
                 patch.dict(os.environ,env,clear=True), \
                 patch.object(autopost,"meta",return_value={"id":account_id,"username":"bisabikinweb.id"}), \
                 patch.object(autopost,"github_state",return_value=({"entries":entries},"sha0")), \
                 patch.object(autopost,"write_state") as write, \
                 patch.object(autopost,"create_media_container") as create:
                with self.assertRaisesRegex(autopost.SafeStop,error):
                    autopost.live_publish({"id":item_id,"date":now.date().isoformat(),"slot":"08:00"})
                write.assert_not_called()
                create.assert_not_called()

    def test_live_publish_daily_cap_blocks_before_claim_or_media_creation(self):
        now=dt.datetime.now(TZ)
        stamp=dt.datetime.now(dt.timezone.utc).isoformat()
        entries={f"post-{i}":{"status":"published","claimed_at":stamp} for i in range(5)}
        account_id="123456789012"
        item={"id":"fresh-approved-post","date":now.date().isoformat(),"slot":"08:00"}
        env={"IG_AUTOPUBLISH_ENABLED":"true","GITHUB_REF":"refs/heads/main",
             "IG_ACCESS_TOKEN":"mock-token","IG_USER_ID":account_id,
             "GITHUB_TOKEN":"mock-gh","GITHUB_REPOSITORY":"mejaviskinc/bisabikinweb"}
        with patch.dict(os.environ,env,clear=True), \
             patch.object(autopost,"meta",return_value={"id":account_id,"username":"bisabikinweb.id"}), \
             patch.object(autopost,"github_state",return_value=({"entries":entries},"sha0")), \
             patch.object(autopost,"write_state") as write, \
             patch.object(autopost,"create_media_container") as create:
            with self.assertRaisesRegex(autopost.SafeStop,"Daily publishing cap reached"):
                autopost.live_publish(item)
            write.assert_not_called()
            create.assert_not_called()


if __name__=="__main__": unittest.main()
