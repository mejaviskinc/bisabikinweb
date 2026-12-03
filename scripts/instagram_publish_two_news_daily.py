#!/usr/bin/env python3
"""Render exactly two five-slide BisaBikinWeb news carousels and publish only within reserved daily capacity."""
import datetime as dt
import hashlib
import io
import json
import os
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

from PIL import Image, ImageDraw, ImageFont, ImageOps
from instagram_autopost import (
    SafeStop, eligible, github_state, live_publish, meta,
    daily_publish_counts, DAILY_PUBLISH_LIMIT, DAILY_NEWS_LIMIT
)
from instagram_carousel60_publish_one import upload_once, image_available, quota_available

REPO = "mejaviskinc/bisabikinweb"
MANIFEST = Path("social/instagram/news-carousels/daily/current.json")
WIB = ZoneInfo("Asia/Jakarta")
W, H = 1080, 1350
PHOTO_H = 850
GREEN = (182, 255, 0)
WHITE = (250, 250, 250)
BLACK = (5, 5, 6)

BOLD_CANDIDATES = (
    "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf",
    "/usr/share/fonts/opentype/inter/Inter-Bold.otf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
)
REG_CANDIDATES = (
    "/usr/share/fonts/opentype/inter/Inter-Regular.otf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
)

def first_font(candidates):
    for path in candidates:
        if Path(path).is_file():
            return path
    raise SafeStop("Font sans-serif yang dibutuhkan tidak tersedia")

FONT_BOLD = first_font(BOLD_CANDIDATES)
FONT_REG = first_font(REG_CANDIDATES)
FONT_FAMILY = "Inter" if "/inter/" in FONT_BOLD.lower() and "/inter/" in FONT_REG.lower() else "DejaVu Sans"
print("FONT_FAMILY=" + FONT_FAMILY, flush=True)


def wrap_text(draw, text, font, max_width):
    lines, current = [], ""
    for word in text.split():
        proposed = (current + " " + word).strip()
        if current and draw.textlength(proposed, font=font) > max_width:
            lines.append(current)
            current = word
        else:
            current = proposed
        if draw.textlength(current, font=font) > max_width:
            raise SafeStop("Satu kata melebihi lebar teks tetap")
    if current:
        lines.append(current)
    return lines


def download_photo(photo):
    name = photo["file"]
    storage_name = name.replace(" ", "_")
    digest = hashlib.md5(storage_name.encode("utf-8")).hexdigest()
    url = (
        "https://upload.wikimedia.org/wikipedia/commons/"
        + digest[0] + "/" + digest[:2] + "/" + urllib.parse.quote(storage_name)
    )
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "BisaBikinWebEditorial/1.0 (https://bisabikinweb.site; Wikimedia Commons licensed-photo use)"}
    )
    with urllib.request.urlopen(request, timeout=45) as response:
        if response.status != 200 or not response.geturl().startswith("https://upload.wikimedia.org/"):
            raise SafeStop("Foto Commons tidak dapat diverifikasi dari host sumber")
        raw = response.read(15_000_001)
    if len(raw) > 15_000_000:
        raise SafeStop("Foto sumber melebihi batas ukuran")
    try:
        with Image.open(io.BytesIO(raw)) as image:
            print(
                f"PHOTO_SOURCE_QC file={name} format={image.format} size={image.size}",
                flush=True,
            )
            if image.format not in ("JPEG", "MPO") or min(image.size) < 700:
                raise SafeStop("Foto sumber bukan JPEG layak atau resolusinya terlalu kecil: " + name)
            return ImageOps.exif_transpose(image).convert("RGB")
    except (OSError, ValueError):
        raise SafeStop("Foto sumber tidak dapat dibaca") from None


def render_slide(photo, centering, category, headline, narrative, date_label, is_final):
    canvas = Image.new("RGB", (W, H), BLACK)
    crop = ImageOps.fit(
        photo, (W, PHOTO_H), method=Image.Resampling.LANCZOS,
        centering=tuple(centering)
    )
    canvas.paste(crop, (0, 0))

    # Smooth fade from the full-bleed photo into the solid black text field.
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fade = ImageDraw.Draw(overlay)
    for y in range(470, 971):
        alpha = round(255 * (y - 470) / 500)
        fade.line((0, y, W, y), fill=(0, 0, 0, alpha))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), overlay).convert("RGB")
    draw = ImageDraw.Draw(canvas)

    category_font = ImageFont.truetype(FONT_BOLD, 30)
    headline_font = ImageFont.truetype(FONT_BOLD, 60)
    body_font = ImageFont.truetype(FONT_REG, 32)
    footer_bold = ImageFont.truetype(FONT_BOLD, 30)
    footer_regular = ImageFont.truetype(FONT_REG, 30)

    headline_lines = wrap_text(draw, headline, headline_font, 940)
    body_lines = wrap_text(draw, narrative, body_font, 940)
    if not 2 <= len(headline_lines) <= 4:
        raise SafeStop("Headline wajib 2–4 baris pada ukuran tetap: " + headline)
    if not 2 <= len(body_lines) <= 4:
        raise SafeStop("Narasi wajib 2–4 baris pada ukuran tetap: " + headline)

    # Lime category pill.
    category_width = int(draw.textlength(category, font=category_font))
    draw.rounded_rectangle(
        (70, 735, 70 + category_width + 34, 790),
        radius=16, fill=GREEN
    )
    draw.text((87, 743), category, font=category_font, fill=BLACK)

    # Thin lime rail and fixed 60 px headline / 70 px leading.
    headline_y = 818
    draw.rectangle(
        (70, headline_y, 77, headline_y + len(headline_lines) * 70 - 9),
        fill=GREEN
    )
    for index, line in enumerate(headline_lines):
        draw.text((100, headline_y + index * 70), line, font=headline_font, fill=WHITE)

    # Fixed 32 px narrative / 39 px leading; no auto-fit.
    body_y = headline_y + len(headline_lines) * 70 + 16
    if body_y + len(body_lines) * 39 > 1205:
        raise SafeStop("Narasi bertabrakan dengan footer: " + headline)
    for index, line in enumerate(body_lines):
        draw.text((70, body_y + index * 39), line, font=body_font, fill=(232, 232, 232))

    # Consistent website/date footer.
    website = "bisabikinweb.site"
    draw.text((70, 1270), website, font=footer_bold, fill=WHITE)
    separator_x = 70 + int(draw.textlength(website, font=footer_bold)) + 26
    draw.line((separator_x, 1268, separator_x, 1310), fill=WHITE, width=2)
    draw.text((separator_x + 22, 1270), date_label, font=footer_regular, fill=WHITE)

    # Right-hand carousel arrow; final slide uses a restrained check mark.
    draw.ellipse((970, 1250, 1040, 1320), fill=(43, 43, 46))
    if is_final:
        draw.line((988, 1286, 1001, 1299, 1021, 1277), fill=WHITE, width=5)
    else:
        draw.line((985, 1285, 1018, 1285), fill=WHITE, width=5)
        draw.line((1004, 1272, 1018, 1285, 1004, 1298), fill=WHITE, width=5)

    output = io.BytesIO()
    canvas.save(output, format="JPEG", quality=94, subsampling=0, optimize=True)
    payload = output.getvalue()
    with Image.open(io.BytesIO(payload)) as check:
        if check.format != "JPEG" or check.size != (1080, 1350):
            raise SafeStop("QC dimensi slide gagal")
    return payload


def main():
    if os.getenv("GITHUB_REPOSITORY") != REPO or os.getenv("GITHUB_REF") != "refs/heads/main":
        raise SafeStop("Hanya repository owner dan branch main yang diizinkan")
    if os.getenv("IG_AUTOPUBLISH_ENABLED") != "true":
        raise SafeStop("Gerbang autopublish belum aktif")
    required_env = ("IG_ACCESS_TOKEN", "IG_USER_ID", "GITHUB_TOKEN")
    if any(not os.getenv(key) for key in required_env):
        raise SafeStop("Kredensial Instagram atau GitHub tidak lengkap")

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    today = dt.datetime.now(WIB).date().isoformat()
    if manifest.get("date_wib") != today:
        print("STALE_MANIFEST_SKIP expected=" + today, flush=True)
        return 0
    topics = manifest.get("topics")
    if (
        manifest.get("account") != "bisabikinweb.id"
        or manifest.get("website") != "bisabikinweb.site"
        or manifest.get("approved_to_publish") is not True
        or manifest.get("required_carousels") != 2
        or manifest.get("required_slides_each") != 5
        or not isinstance(topics, list) or len(topics) != 2
    ):
        raise SafeStop("Manifest tidak memenuhi ketentuan dua carousel")
    if len({topic.get("id") for topic in topics}) != 2:
        raise SafeStop("ID carousel duplikat")

    now = dt.datetime.now(WIB)
    date_label = manifest["date_label"]
    state, _ = github_state(REPO, os.environ["GITHUB_TOKEN"])
    entries = state["entries"]
    uncertain = [
        topic["id"] for topic in topics
        if topic["id"] in entries
        and not (
            entries[topic["id"]].get("status") == "published"
            and str(entries[topic["id"]].get("instagram_media_id", "")).isdigit()
        )
    ]
    if uncertain:
        print("UNCERTAIN_EXISTING_CLAIM_SKIP " + ",".join(uncertain), flush=True)
        return 0

    ready = []
    for topic in topics:
        if topic["id"] in entries:
            print("ALREADY_PUBLISHED_SKIP " + topic["id"], flush=True)
            continue
        if (
            topic.get("fact_checked") is not True
            or topic.get("rights_verified") is not True
            or len(topic.get("photos", [])) != 5
            or len(topic.get("slides", [])) != 5
            or len(topic.get("caption", "")) > 2200
        ):
            raise SafeStop("Konten belum lolos pemeriksaan fakta, hak foto, atau jumlah slide")
        photos = [download_photo(photo) for photo in topic["photos"]]
        image_urls = []
        for index, slide in enumerate(topic["slides"], start=1):
            photo_index = slide["photo_index"]
            if type(photo_index) is not int or not 0 <= photo_index < len(photos):
                raise SafeStop("Indeks foto slide tidak valid")
            payload = render_slide(
                photos[photo_index],
                topic["photos"][photo_index].get("centering", [0.5, 0.5]),
                topic["category"], slide["headline"], slide["body"],
                date_label, index == 5
            )
            asset_path = (
                "instagram-news/" + today.replace("-", "") + "/"
                + topic["slug"] + "/slide_" + f"{index:02d}" + ".jpg"
            )
            image_url = upload_once(asset_path, payload)
            image_available(image_url)
            image_urls.append(image_url)
        record = {
            "id": topic["id"],
            "date": today,
            "slot": now.strftime("%H:%M"),
            "caption": topic["caption"],
            "source_url": topic["source_url"],
            "rights_note": topic["rights_note"],
            "fact_checked": True,
            "rights_verified": True,
            "status": "approved",
            "image_urls": image_urls,
        }
        eligible(record, today, record["slot"])
        ready.append(record)
        print("RENDER_QC_OK id=" + topic["id"] + " slides=5 dimensions=1080x1350", flush=True)

    if not ready:
        print("BOTH_DAILY_NEWS_ALREADY_CONFIRMED", flush=True)
        return 0

    counts = daily_publish_counts(entries)
    if counts["total"] + len(ready) > DAILY_PUBLISH_LIMIT or counts["news"] + len(ready) > DAILY_NEWS_LIMIT:
        print(
            "READY_NOT_PUBLISHED_DAILY_CAP "
            f"total={counts['total']}/{DAILY_PUBLISH_LIMIT} "
            f"news={counts['news']}/{DAILY_NEWS_LIMIT} "
            f"other={counts['other']}; staged={len(ready)}",
            flush=True,
        )
        return 0

    token, user_id = os.environ["IG_ACCESS_TOKEN"], os.environ["IG_USER_ID"]
    profile = meta("GET", user_id, token, {"fields": "id,username"}, stage="PROFILE_ACCESS")
    if str(profile.get("id")) != user_id or profile.get("username", "").lower() != "bisabikinweb.id":
        raise SafeStop("Akun Instagram yang terhubung tidak cocok dengan @bisabikinweb.id")
    if not quota_available(token, user_id):
        print("READY_NOT_PUBLISHED_META_QUOTA", flush=True)
        return 0

    for item in ready:
        live_publish(item)
        time.sleep(8)
    print("DAILY_NEWS_PUBLICATION_CHECK_COMPLETE published=" + str(len(ready)), flush=True)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (SafeStop, OSError, ValueError, KeyError) as exc:
        print("SAFE_STOP: " + str(exc), file=sys.stderr)
        raise SystemExit(2)
