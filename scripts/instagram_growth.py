#!/usr/bin/env python3
"""Read-only growth analytics. Never creates or publishes Meta media."""
import argparse
import collections
import datetime as dt
import json
import os
import re
import sys
from pathlib import Path
from zoneinfo import ZoneInfo
from instagram_autopost import DAILY_NEWS_LIMIT, DAILY_OTHER_LIMIT, DAILY_PUBLISH_LIMIT, daily_publish_counts

TZ = ZoneInfo("Asia/Jakarta")
ROOT = Path("social/instagram")
SLOTS = ("07:00", "10:00", "12:30", "16:30", "19:30")

def category(key):
    if "news" in key: return "news"
    if "quote" in key or re.search(r"-q[0-9]+-", key): return "quotes"
    if "carousel" in key: return "carousel"
    if "reel" in key: return "reels"
    return "other"

def stamp(record):
    try:
        value = dt.datetime.fromisoformat(record.get("published_at") or record["claimed_at"])
        return value.astimezone(TZ) if value.tzinfo else None
    except (ValueError, TypeError, KeyError, AttributeError):
        return None

def audit(entries, now):
    days7 = {str(now.date()-dt.timedelta(days=i)): 0 for i in range(7)}
    days30 = {str(now.date()-dt.timedelta(days=i)): 0 for i in range(30)}
    groups7 = collections.Counter()
    groups30 = collections.Counter()
    today = []
    unknown = 0
    published_records = 0
    with_media_id = 0
    media_ids = []
    timestamp_sources = collections.Counter()
    for key, rec in entries.items():
        if rec.get("status") != "published": continue
        published_records += 1
        media_id = str(rec.get("instagram_media_id", "")).strip()
        if re.fullmatch(r"[0-9]{8,30}", media_id):
            with_media_id += 1
            media_ids.append(media_id)
        timestamp_sources["published_at" if rec.get("published_at") else "claimed_at" if rec.get("claimed_at") else "missing"] += 1
        when = stamp(rec)
        if when is None:
            unknown += 1
            continue
        date = str(when.date())
        if date in days7 and when <= now:
            days7[date] += 1
            groups7[category(key)] += 1
        if date in days30 and when <= now:
            days30[date] += 1
            groups30[category(key)] += 1
        if when.date() == now.date() and when <= now:
            today.append(when)
    total7 = sum(days7.values())
    total30 = sum(days30.values())
    attempts = daily_publish_counts(entries, now)
    return {
        "source":"GitHub publication state; timestamps may be claim times, not verified Meta publish times",
        "daily_last_7":dict(sorted(days7.items())),
        "format_last_7":dict(groups7),
        "total_last_7":total7,
        "average_per_day_last_7":round(total7/7,2),
        "daily_last_30":dict(sorted(days30.items())),
        "format_last_30":dict(groups30),
        "total_last_30":total30,
        "average_per_day_last_30":round(total30/30,2),
        "active_days_last_30":sum(1 for value in days30.values() if value>0),
        "today":len(today),
        "unknown_timestamp":unknown,
        "github_published_records":published_records,
        "records_with_meta_media_id":with_media_id,
        "unique_meta_media_ids":len(set(media_ids)),
        "duplicate_meta_media_ids":len(media_ids)-len(set(media_ids)),
        "timestamp_basis_counts":dict(timestamp_sources),
        "target_daily":DAILY_PUBLISH_LIMIT,
        "publisher_daily_cap":DAILY_PUBLISH_LIMIT,
        "publisher_daily_news_cap":DAILY_NEWS_LIMIT,
        "publisher_daily_other_cap":DAILY_OTHER_LIMIT,
        "today_attempts":attempts["total"],
        "today_news_attempts":attempts["news"],
        "today_other_attempts":attempts["other"],
        "remaining_target":max(0,DAILY_PUBLISH_LIMIT-attempts["total"]),
        "remaining_news_slots":max(0,DAILY_NEWS_LIMIT-attempts["news"]),
        "remaining_other_slots":max(0,DAILY_OTHER_LIMIT-attempts["other"]),
        "recommendation":"Daily cap reached; shared-publisher posts are blocked today" if attempts["total"]>=DAILY_PUBLISH_LIMIT else "Review approved items against remaining total, news, and non-news capacity",
        "experimental_slots_wib":list(SLOTS),
        "enforced":True,
        "cap_scope":"shared live_publish gate; legacy high-frequency quote/carousel/recovery schedules are manual-only during this experiment"
    }

def queue_reconciliation(items, entries):
    """Compare approved queue labels with the publisher ledger; never mutates queues."""
    queue_statuses = collections.Counter(str(item.get("status", "missing")) for item in items)
    published_with_media_id = 0
    stale_approved_labels = 0
    planned_date_vs_claim_date_mismatches = 0
    approved_without_ledger = 0
    published_without_media_id = 0
    for item in items:
        item_id = item.get("id")
        record = entries.get(item_id) if isinstance(item_id, str) else None
        if item.get("status") == "approved" and not record:
            approved_without_ledger += 1
        if not isinstance(record, dict) or record.get("status") != "published":
            continue
        media_id = str(record.get("instagram_media_id", ""))
        if not re.fullmatch(r"[0-9]{8,30}", media_id):
            published_without_media_id += 1
            continue
        published_with_media_id += 1
        if item.get("status") == "approved":
            stale_approved_labels += 1
        when = stamp(record)
        planned_date = item.get("date")
        if when and isinstance(planned_date, str) and when.date().isoformat() != planned_date:
            planned_date_vs_claim_date_mismatches += 1
    return {
        "queue_items": len(items),
        "queue_statuses": dict(queue_statuses),
        "ledger_published_with_media_id": published_with_media_id,
        "stale_approved_labels": stale_approved_labels,
        "approved_without_ledger": approved_without_ledger,
        "published_without_media_id": published_without_media_id,
        "planned_date_vs_claim_date_mismatches": planned_date_vs_claim_date_mismatches,
        "source_note": "Ledger status is written only after Meta media_publish returns a numeric media ID; claimed_at is not an independently verified publish timestamp."
    }


def main():
    p=argparse.ArgumentParser(description="Read-only GitHub publication audit; no Meta Insights collection.")
    p.add_argument("--output",type=Path)
    a=p.parse_args()
    if a.output and not a.output.is_absolute():
        p.error("Output path must be absolute")
    now=dt.datetime.now(TZ)
    entries=json.loads((ROOT/"state.json").read_text(encoding="utf-8"))["entries"]
    report={"generated_at":now.isoformat(),"audit":audit(entries,now)}
    queue_reports={}
    for queue_name in ("queue.json","quotes_200_queue.json"):
        queue_path=ROOT/queue_name
        if queue_path.is_file():
            queue_data=json.loads(queue_path.read_text(encoding="utf-8"))
            queue_reports[queue_name]=queue_reconciliation(queue_data.get("items",[]),entries)
    report["queue_reconciliation"]=queue_reports
    if a.output:
        fd=os.open(a.output,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
        with os.fdopen(fd,"w") as f: json.dump(report,f,indent=2)
        print("Publication audit created; no Meta metrics collected")
    else:
        print(json.dumps(report,indent=2))
    return 0

if __name__=="__main__":
    try: sys.exit(main())
    except (OSError,ValueError,KeyError,TypeError):
        print("GROWTH_SAFE_STOP: publication state or output unavailable",file=sys.stderr)
        sys.exit(2)
