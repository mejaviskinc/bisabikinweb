#!/usr/bin/env python3
"""BisaBikinWeb Instagram: dry-run by default; fail-closed when publishing."""
import argparse, base64, datetime as dt, json, os, re, sys, time
import urllib.parse, urllib.request, urllib.error
from pathlib import Path
from zoneinfo import ZoneInfo

SLOTS = ("07:00", "07:17", "07:40", "07:57", "08:00", "08:20", "08:37", "08:45", "09:00", "09:17", "09:30", "09:40", "09:57", "10:20", "10:30", "10:37", "11:00", "11:17", "11:40", "11:45", "11:57", "12:20", "12:30", "12:37", "13:00", "13:17", "13:40", "13:57", "14:00", "14:20", "14:37", "14:45", "15:00", "15:17", "15:30", "15:40", "15:57", "16:20", "16:30", "16:37", "17:00", "17:17", "17:40", "17:45", "17:57", "18:20", "18:30", "18:37", "19:00", "19:17", "19:40", "19:57", "20:00", "20:20", "20:37", "20:45", "21:00", "21:17", "21:30", "21:40", "21:57", "22:20", "22:37", "23:00", "23:17")
STATE = "social/instagram/state.json"

class SafeStop(Exception):
    pass

# Organic growth experiment: at most five shared-publisher attempts per WIB day.
# Reserve two slots for the existing two-news-carousel task and allow at most three non-news posts.
# Legacy high-frequency queues stay intact but are manual-only until approved Reels/Gen-Z slots exist.
DAILY_PUBLISH_LIMIT = 5
DAILY_NEWS_LIMIT = 2
DAILY_OTHER_LIMIT = 3
NEWS_ID_PREFIX = "bbweb-news-"
WIB = ZoneInfo("Asia/Jakarta")


def daily_publish_counts(entries, now=None):
    """Count all attempts and the reserved news/other shares in WIB."""
    if not isinstance(entries, dict):
        raise SafeStop("State entries tidak valid untuk batas publikasi harian")
    now = now or dt.datetime.now(WIB)
    if now.tzinfo is None:
        raise SafeStop("Waktu audit harus memiliki timezone")
    today = now.astimezone(WIB).date().isoformat()
    counts = {"total": 0, "news": 0, "other": 0}
    for content_id, record in entries.items():
        if not isinstance(record, dict) or record.get("status") not in ("claimed", "published"):
            continue
        raw = record.get("claimed_at") or record.get("published_at")
        try:
            when = dt.datetime.fromisoformat(raw)
            if when.tzinfo is None:
                raise ValueError("timezone missing")
            same_day = when.astimezone(WIB).date().isoformat() == today
        except (TypeError, ValueError):
            # Fail closed for same-day records with malformed timestamps.
            same_day = record.get("date") == today
        if same_day:
            counts["total"] += 1
            if str(content_id).startswith(NEWS_ID_PREFIX):
                counts["news"] += 1
            else:
                counts["other"] += 1
    return counts


def daily_publish_attempts(entries, now=None):
    return daily_publish_counts(entries, now)["total"]

def media_urls(item):
    """Accept one JPEG or a proper Instagram carousel (2–10 distinct JPEGs)."""
    single = "image_url" in item
    multiple = "image_urls" in item
    if single == multiple:
        raise SafeStop("Pilih tepat satu: image_url atau image_urls")
    if single:
        urls = [item["image_url"]]
    else:
        urls = item["image_urls"]
        if not isinstance(urls, list) or not 2 <= len(urls) <= 10:
            raise SafeStop("Carousel memerlukan 2–10 gambar")
    if any(not isinstance(url, str) or not url.strip() for url in urls):
        raise SafeStop("URL gambar harus teks nonkosong")
    if len(set(urls)) != len(urls):
        raise SafeStop("Gambar carousel duplikat")
    for image_url in urls:
        url = urllib.parse.urlsplit(image_url)
        if url.scheme != "https" or not url.hostname or url.username or url.password:
            raise SafeStop("URL gambar wajib HTTPS publik")
        if not url.path.lower().endswith((".jpg", ".jpeg")):
            raise SafeStop("Gambar Instagram harus JPEG")
    return urls


def eligible(item, date, slot, dry_run=False):
    required = ("id", "date", "slot", "caption", "source_url", "rights_note")
    if any(not isinstance(item.get(k), str) or not item[k].strip() for k in required):
        raise SafeStop("Data konten belum lengkap")
    if (item["date"], item["slot"], item.get("status")) != (date, slot, "approved"):
        raise SafeStop("Tanggal, slot, atau persetujuan konten tidak sesuai")
    if item.get("fact_checked") is not True or item.get("rights_verified") is not True:
        raise SafeStop("Verifikasi fakta dan hak gambar wajib")
    if item.get("simulation_only") and not dry_run:
        raise SafeStop("Konten simulasi dilarang terbit")
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{3,75}", item["id"]):
        raise SafeStop("ID konten tidak valid")
    if not 10 <= len(item["caption"]) <= 2200:
        raise SafeStop("Caption harus 10–2200 karakter")
    source = urllib.parse.urlsplit(item["source_url"])
    if source.scheme != "https" or not source.hostname or source.username or source.password:
        raise SafeStop("Sumber konten harus HTTPS")
    media_urls(item)
    return item

def find_item(queue, date, slot):
    rows = queue.get("items")
    if not isinstance(rows, list):
        raise SafeStop("queue.json membutuhkan array items")
    if len({item.get("id") for item in rows}) != len(rows):
        raise SafeStop("ID konten duplikat")
    found = [r for r in rows if r.get("date") == date and r.get("slot") == slot and r.get("status") == "approved"]
    if len(found) != 1:
        raise SafeStop(f"Diperlukan tepat satu konten approved, ditemukan {len(found)}")
    return found[0]

def api(method, url, token, form=None, data=None):
    headers = {"Authorization": "Bearer " + token, "Accept": "application/json"}
    body = None
    if form is not None:
        body = urllib.parse.urlencode(form).encode()
        headers["Content-Type"] = "application/x-www-form-urlencoded"
    if data is not None:
        body = json.dumps(data).encode()
        headers["Content-Type"] = "application/json"
    try:
        req = urllib.request.Request(url, headers=headers, data=body, method=method)
        with urllib.request.urlopen(req, timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        # Never show the authorization token or unredacted provider response.
        detail = ""
        try:
            error = json.loads(exc.read(65536)).get("error", {})
            # Only numeric codes are logged; messages may contain sensitive data.
            code, subcode = error.get("code"), error.get("error_subcode")
            if type(code) is int:
                detail += f"; code={code}"
            if type(subcode) is int:
                detail += f"; subcode={subcode}"
            if code == 190:
                detail += "; ACTION_REQUIRED: renew IG_ACCESS_TOKEN in GitHub Secrets"
            if code in (10, 200):
                detail += "; META_PERMISSION_DENIED: periksa izin publish, peran akun, App Review, dan host login"
        except (ValueError, AttributeError, TypeError):
            pass
        raise SafeStop(f"Provider HTTP {exc.code}{detail}; periksa dashboard; jangan retry otomatis") from None
    except (urllib.error.URLError, ValueError, TimeoutError):
        raise SafeStop("Permintaan jaringan gagal; cek status secara manual") from None

def meta(method, path, token, params=None, stage="META_API"):
    base = os.getenv("IG_GRAPH_BASE", "https://graph.facebook.com")
    version = os.getenv("IG_GRAPH_VERSION", "v26.0")
    if base not in ("https://graph.facebook.com", "https://graph.instagram.com"):
        raise SafeStop("Host Meta API tidak valid")
    if not re.fullmatch(r"v\d+\.0", version):
        raise SafeStop("Versi Graph API tidak valid")
    url = f"{base}/{version}/{path}"
    if method == "GET" and params:
        url += "?" + urllib.parse.urlencode(params)
    try:
        return api(method, url, token, form=params if method == "POST" else None)
    except SafeStop as exc:
        raise SafeStop(f"{stage}: {exc}") from None

def github_state(repository, token):
    if not re.fullmatch(r"[\w.-]+/[\w.-]+", repository):
        raise SafeStop("GITHUB_REPOSITORY tidak valid")
    url = f"https://api.github.com/repos/{repository}/contents/{STATE}?ref=main"
    response = api("GET", url, token)
    data = json.loads(base64.b64decode(response["content"]).decode())
    if not isinstance(data.get("entries"), dict):
        raise SafeStop("State tidak valid")
    return data, response["sha"]

def write_state(repository, token, state, sha, message):
    encoded = base64.b64encode((json.dumps(state, indent=2) + "\n").encode()).decode()
    url = f"https://api.github.com/repos/{repository}/contents/{STATE}"
    result = api("PUT", url, token, data={"message": message, "content": encoded, "sha": sha, "branch": "main"})
    return result["content"]["sha"]

def wait_for_media(container_id, token, stage):
    if not str(container_id).isdigit():
        raise SafeStop(f"{stage}: Meta tidak mengembalikan ID media numerik")
    for i in range(8):
        result = meta("GET", str(container_id), token, {"fields": "status_code"}, stage=stage + "_STATUS")
        status = result.get("status_code")
        if status == "FINISHED":
            return
        if status in ("ERROR", "EXPIRED", "PUBLISHED"):
            raise SafeStop(f"{stage}: status container {status}; jangan retry otomatis")
        if i < 7:
            time.sleep(5)
    raise SafeStop(f"{stage}: container belum siap; periksa Meta sebelum ulang")


def create_media_container(item, user_id, token):
    urls = media_urls(item)
    if len(urls) == 1:
        response = meta("POST", user_id + "/media", token,
                        {"image_url": urls[0], "caption": item["caption"]}, stage="IMAGE_CREATE")
        return str(response.get("id", ""))
    children = []
    for index, url in enumerate(urls, start=1):
        response = meta("POST", user_id + "/media", token,
                        {"image_url": url, "is_carousel_item": "true"},
                        stage=f"CAROUSEL_CHILD_{index}_CREATE")
        child_id = str(response.get("id", ""))
        wait_for_media(child_id, token, f"CAROUSEL_CHILD_{index}")
        children.append(child_id)
    response = meta("POST", user_id + "/media", token,
                    {"media_type": "CAROUSEL", "children": ",".join(children),
                     "caption": item["caption"]}, stage="CAROUSEL_PARENT_CREATE")
    return str(response.get("id", ""))


def live_publish(item):
    if os.getenv("IG_AUTOPUBLISH_ENABLED") != "true" or os.getenv("GITHUB_REF") != "refs/heads/main":
        raise SafeStop("Auto-publish terkunci; hanya branch main yang diizinkan")
    required = ("IG_ACCESS_TOKEN", "IG_USER_ID", "GITHUB_TOKEN", "GITHUB_REPOSITORY")
    if any(not os.getenv(name) for name in required):
        raise SafeStop("Kredensial belum lengkap")
    token, user_id = os.environ["IG_ACCESS_TOKEN"], os.environ["IG_USER_ID"]
    gh_token, repo = os.environ["GITHUB_TOKEN"], os.environ["GITHUB_REPOSITORY"]
    if not re.fullmatch(r"\d{8,30}", user_id):
        raise SafeStop("IG_USER_ID harus ID numerik profesional")
    profile = meta("GET", user_id, token, {"fields": "id,username"}, stage="PROFILE_ACCESS")
    if str(profile.get("id")) != user_id or profile.get("username", "").lower() != "bisabikinweb.id":
        raise SafeStop("PROFILE_ACCESS: ID atau username berbeda dengan @bisabikinweb.id")

    # Claim once before creating media containers; failed/uncertain attempts
    # are never automatically retried, preventing duplicate Instagram posts.
    state, sha = github_state(repo, gh_token)
    if item["id"] in state["entries"]:
        raise SafeStop("Konten pernah diklaim: jangan ulangi; cek state dan Instagram")
    counts = daily_publish_counts(state["entries"])
    if counts["total"] >= DAILY_PUBLISH_LIMIT:
        raise SafeStop(
            f"Daily publishing cap reached ({counts['total']}/{DAILY_PUBLISH_LIMIT} WIB attempts); "
            "no new claim or Instagram publication was made"
        )
    is_news = item["id"].startswith(NEWS_ID_PREFIX)
    if is_news and counts["news"] >= DAILY_NEWS_LIMIT:
        raise SafeStop(f"Daily news reservation already used ({counts['news']}/{DAILY_NEWS_LIMIT})")
    if not is_news and counts["other"] >= DAILY_OTHER_LIMIT:
        raise SafeStop(
            f"Non-news daily share used ({counts['other']}/{DAILY_OTHER_LIMIT}); "
            "two daily slots are reserved for news carousels"
        )
    print(
        f"DAILY_CAP total={counts['total']}/{DAILY_PUBLISH_LIMIT} "
        f"news={counts['news']}/{DAILY_NEWS_LIMIT} other={counts['other']}/{DAILY_OTHER_LIMIT}",
        flush=True,
    )
    state["entries"][item["id"]] = {
        "status": "claimed", "date": item["date"], "slot": item["slot"],
        "claimed_at": dt.datetime.now(dt.timezone.utc).isoformat(),
    }
    sha = write_state(repo, gh_token, state, sha, "claim instagram content " + item["id"])

    container_id = create_media_container(item, user_id, token)
    wait_for_media(container_id, token, "PUBLISH_CONTAINER")
    published = meta("POST", user_id + "/media_publish", token,
                     {"creation_id": container_id}, stage="MEDIA_PUBLISH")
    media_id = str(published.get("id", ""))
    if not media_id.isdigit():
        raise SafeStop("Tidak ada konfirmasi publikasi; klaim tetap dicatat")
    state["entries"][item["id"]].update({
        "status": "published", "instagram_media_id": media_id
    })
    write_state(repo, gh_token, state, sha, "instagram published " + item["id"])
    print("PUBLISHED item=" + item["id"] + " media_id=" + media_id)

def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--queue", default="social/instagram/queue.json")
    parser.add_argument("--slot", required=True, choices=SLOTS)
    parser.add_argument("--date", default=dt.datetime.now(ZoneInfo("Asia/Jakarta")).date().isoformat())
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--dry-run", action="store_true")
    group.add_argument("--publish", action="store_true")
    args = parser.parse_args(argv)
    try:
        queue = json.loads(Path(args.queue).read_text(encoding="utf-8"))
        item = eligible(find_item(queue, args.date, args.slot), args.date, args.slot, args.dry_run)
        if args.dry_run:
            print(f"DRY_RUN_OK item={item['id']} {args.date} {args.slot}; no Meta calls / no publishing")
        else:
            live_publish(item)
        return 0
    except (SafeStop, OSError, ValueError, KeyError) as exc:
        print("SAFE_STOP: " + str(exc), file=sys.stderr)
        return 2

if __name__ == "__main__":
    raise SystemExit(main())
