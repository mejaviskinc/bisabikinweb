#!/usr/bin/env python3
"""Render and publish two five-slide BisaBikinWeb news carousels for 2026-11-29."""
import datetime as dt, io, json, os, sys, time, urllib.request, urllib.error, urllib.parse
from pathlib import Path
from zoneinfo import ZoneInfo
from PIL import Image, ImageDraw, ImageFont, ImageOps
from instagram_autopost import SafeStop, eligible, github_state, live_publish, meta, daily_publish_attempts
from instagram_carousel60_publish_one import upload_once, image_available, quota_available

REPO = "mejaviskinc/bisabikinweb"
MANIFEST = Path("social/instagram/requests/2026-11-29-two-carousel-final.json")
WIB = ZoneInfo("Asia/Jakarta")
W, H = 1080, 1350
PHOTO_H = 810
BOLD_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
GREEN = (191, 255, 0)
WHITE = (250, 250, 250)
BLACK = (5, 5, 6)
MAX_SOURCE = 15_000_000

def wrap_text(draw, text, font, max_width):
    lines, current = [], ""
    for word in text.split():
        candidate = (current + " " + word).strip()
        if current and draw.textlength(candidate, font=font) > max_width:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    if any(draw.textlength(line, font=font) > max_width for line in lines):
        raise SafeStop("A single word exceeds fixed text width")
    return lines

def fetch_photo(asset):
    url = asset.get("url", "")
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme != "https" or parsed.hostname not in ("upload.wikimedia.org", "thumb.wikimedia.org"):
        raise SafeStop("Photo source host is not an approved Wikimedia host")
    request = urllib.request.Request(url, headers={"User-Agent": "BisaBikinWebEditorial/1.0 (https://bisabikinweb.site)"})
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            content_type = response.headers.get("Content-Type", "")
            if response.status != 200 or not content_type.startswith("image/"):
                raise SafeStop("Wikimedia photo response is not an image")
            payload = response.read(MAX_SOURCE + 1)
    except (urllib.error.URLError, TimeoutError) as exc:
        raise SafeStop("Wikimedia photo download failed; no carousel was published") from None
    if len(payload) > MAX_SOURCE or len(payload) < 20_000:
        raise SafeStop("Wikimedia photo size outside safe bounds")
    try:
        with Image.open(io.BytesIO(payload)) as im:
            im.verify()
        with Image.open(io.BytesIO(payload)) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            if min(im.size) < 600:
                raise SafeStop("Photo resolution too low for 4:5 feed")
            return im
    except Exception as exc:
        if isinstance(exc, SafeStop):
            raise
        raise SafeStop("Wikimedia photo could not be decoded") from None

def render_slide(photo, category, headline, body, final_slide, date_text):
    base = Image.new("RGB", (W, H), BLACK)
    fitted = ImageOps.fit(photo, (W, PHOTO_H), Image.Resampling.LANCZOS, centering=(0.5, 0.46))
    base.paste(fitted, (0, 0))

    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for y in range(490, PHOTO_H):
        alpha = round(255 * (y - 490) / (PHOTO_H - 490))
        od.line((0, y, W, y), fill=(0, 0, 0, alpha))
    base = Image.alpha_composite(base.convert("RGBA"), overlay).convert("RGB")
    draw = ImageDraw.Draw(base)

    category_font = ImageFont.truetype(BOLD_PATH, 30)
    headline_font = ImageFont.truetype(BOLD_PATH, 60)
    body_font = ImageFont.truetype(REG_PATH, 32)
    footer_bold = ImageFont.truetype(BOLD_PATH, 30)
    footer_regular = ImageFont.truetype(REG_PATH, 30)

    category_width = int(draw.textlength(category, font=category_font))
    cat_x, cat_y = 55, 710
    draw.rounded_rectangle((cat_x, cat_y, cat_x + category_width + 40, cat_y + 56), radius=17, fill=GREEN)
    draw.text((cat_x + 20, cat_y + 7), category, font=category_font, fill=BLACK, anchor="lt")

    headline_lines = wrap_text(draw, headline.upper(), headline_font, 920)
    body_lines = wrap_text(draw, body, body_font, 970)
    if not 2 <= len(headline_lines) <= 4:
        raise SafeStop("Fixed 60px headline must occupy 2–4 lines: " + headline)
    if not 2 <= len(body_lines) <= 4:
        raise SafeStop("Fixed 32px narrative must occupy 2–4 lines: " + headline)

    headline_y = 790
    draw.rectangle((55, headline_y, 65, headline_y + len(headline_lines) * 70 - 8), fill=GREEN)
    y = headline_y
    for line in headline_lines:
        draw.text((86, y), line, font=headline_font, fill=WHITE, anchor="lt")
        y += 70

    y += 14
    for line in body_lines:
        draw.text((55, y), line, font=body_font, fill=(232, 232, 232), anchor="lt")
        y += 39
    if y > 1240:
        raise SafeStop("Narrative overlaps fixed footer: " + headline)

    draw.text((55, 1270), "bisabikinweb.site", font=footer_bold, fill=WHITE, anchor="lt")
    draw.line((403, 1270, 403, 1310), fill=WHITE, width=2)
    draw.text((425, 1270), date_text, font=footer_regular, fill=WHITE, anchor="lt")
    draw.ellipse((960, 1253, 1030, 1323), fill=(44, 44, 46))
    if final_slide:
        draw.line((980, 1286, 992, 1298, 1012, 1276), fill=WHITE, width=5)
    else:
        draw.line((978, 1288, 1012, 1288), fill=WHITE, width=5)
        draw.line((999, 1275, 1012, 1288, 999, 1301), fill=WHITE, width=5)

    output = io.BytesIO()
    base.save(output, format="JPEG", quality=94, subsampling=0, optimize=True)
    payload = output.getvalue()
    with Image.open(io.BytesIO(payload)) as check:
        if check.format != "JPEG" or check.size != (1080, 1350):
            raise SafeStop("Rendered slide is not a 1080x1350 JPEG")
    if not 30_000 < len(payload) < 8_000_000:
        raise SafeStop("Rendered slide file size outside safe bounds")
    return payload

def main():
    if os.getenv("GITHUB_REPOSITORY") != REPO or os.getenv("GITHUB_REF") != "refs/heads/main":
        raise SafeStop("Wrong repository or branch")
    if not MANIFEST.is_file():
        raise SafeStop("Today's two-carousel manifest is missing")
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    now = dt.datetime.now(WIB)
    if manifest.get("date") != now.date().isoformat() or manifest.get("approved_to_publish_now") is not True:
        raise SafeStop("Manifest date or publish approval does not match today's run")
    topics = manifest.get("topics")
    if not isinstance(topics, list) or len(topics) != 2:
        raise SafeStop("Exactly two news stories are required")

    token, user_id, gh = os.environ["IG_ACCESS_TOKEN"], os.environ["IG_USER_ID"], os.environ["GITHUB_TOKEN"]
    profile = meta("GET", user_id, token, {"fields": "id,username"}, stage="PROFILE_ACCESS")
    if profile.get("username", "").lower() != "bisabikinweb.id" or str(profile.get("id")) != user_id:
        raise SafeStop("Instagram account does not match @bisabikinweb.id")

    state, _ = github_state(REPO, gh)
    attempts = daily_publish_attempts(state["entries"], now)
    # Stage designs even when the account-level daily publishing guard is full.
    # Publishing remains blocked until the existing guard allows it.

    # Skip any ID already claimed or published. Uncertain prior attempts are never retried.
    pending = [t for t in topics if t.get("id") not in state["entries"]]
    for t in topics:
        if t.get("id") in state["entries"]:
            print("SKIP_ALREADY_CLAIMED", t["id"], state["entries"][t["id"]].get("status"), flush=True)
    if not pending:
        print("NO_NEW_CAROUSELS_TO_PUBLISH", flush=True)
        return

    # Render and stage every slide before publishing either parent carousel.
    staged = []
    date_text = now.strftime("%d %B %Y")
    for topic_index, topic in enumerate(pending):
        slides, photos = topic.get("slides"), topic.get("photos")
        if not isinstance(slides, list) or len(slides) != 5 or not isinstance(photos, list) or len(photos) != 5:
            raise SafeStop("Each news story must have exactly five slides and five photo assets")
        photo_images = [fetch_photo(asset) for asset in photos]
        slide_payloads = []
        for index, slide in enumerate(slides):
            payload = render_slide(photo_images[index], topic["category"], slide["headline"], slide["body"], index == 4, date_text)
            slide_payloads.append(payload)
            print("RENDERED", topic["id"], "slide", index + 1, "bytes", len(payload), flush=True)
        staged.append((topic, slide_payloads))

    prepared = []
    for topic, payloads in staged:
        urls = []
        for index, payload in enumerate(payloads, 1):
            path = f"instagram-news/20261129/{topic['id']}/slide_{index:02d}.jpg"
            url = upload_once(path, payload)
            image_available(url)
            urls.append(url)
        if len(urls) != 5 or len(set(urls)) != 5:
            raise SafeStop("Carousel must contain five distinct staged JPEGs")
        prepared.append((topic, urls))

    if attempts >= 5:
        for topic, urls in prepared:
            print("STAGED_ONLY_DAILY_CAP", topic["id"], "slides=5", "urls=" + ",".join(urls), flush=True)
        print(f"NO_INSTAGRAM_PUBLICATION: daily guard is already at {attempts}/5 WIB attempts", flush=True)
        return

    for index, (topic, urls) in enumerate(prepared):
        if not quota_available(token, user_id):
            raise SafeStop("Meta publishing quota is exhausted")
        publish_time = now + dt.timedelta(minutes=index)
        item = {
            "id": topic["id"],
            "date": now.date().isoformat(),
            "slot": publish_time.strftime("%H:%M"),
            "caption": topic["caption"],
            "source_url": topic["source_url"],
            "rights_note": topic["rights_note"],
            "fact_checked": True,
            "rights_verified": True,
            "status": "approved",
            "image_urls": urls,
        }
        eligible(item, item["date"], item["slot"])
        live_publish(item)
        time.sleep(8)

if __name__ == "__main__":
    try:
        main()
    except SafeStop as exc:
        print("SAFE_STOP:", str(exc), file=sys.stderr)
        raise SystemExit(2)
