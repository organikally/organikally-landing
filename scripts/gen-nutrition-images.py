#!/usr/bin/env python3
"""Draw the nutrition table picture for the product page gallery.

Reads src/content/nutrition.json and writes public/media/products/<slug>/nutrition.webp,
1000 x 1000. Only products that already have a picture folder get one. Run
write-product-manifest.py afterwards so the store picks the new pictures up.

    python3 scripts/gen-nutrition-images.py [slug ...]

Needs Google Chrome, cwebp and an internet connection (for the site's fonts).
"""
from __future__ import annotations

import base64
import html
import json
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / "public" / "media" / "products"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
LOGO = base64.b64encode((ROOT / "public/brand/organikally-wordmark.png").read_bytes()).decode()

PAGE = """<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;600;700&display=block">
<style>
*{{margin:0;box-sizing:border-box}}
body{{width:1000px;height:1000px;padding:52px 64px 44px;background:#faf9f5;color:#1c1912;
font:400 {size}px/1.15 "Bricolage Grotesque",sans-serif;display:flex;flex-direction:column}}
header{{display:flex;justify-content:space-between;align-items:center;gap:40px}}
header img{{height:62px}}
h1{{font-size:44px;font-weight:700;line-height:1.1}}
.name{{font-size:34px;margin-top:24px;font-weight:600;color:#1e472b}}
.per{{font-size:28px;color:#40392c;margin:4px 0 18px}}
table{{width:100%;flex:1;border-collapse:collapse;border-top:4px solid #1c1912;border-bottom:4px solid #1c1912}}
tr+tr{{border-top:2px solid #e6e0d3}}
th{{text-align:left;font-weight:600}}
.sub th{{font-weight:400;padding-left:36px}}
td{{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}}
.note{{font-size:26px;margin-top:18px;font-weight:600}}
</style>
<header><h1>Nutrition facts</h1><img src="data:image/png;base64,{logo}" alt=""></header>
<p class="name">{name}</p><p class="per">Per {per}, approximate values</p>
<table>{rows}</table>{note}"""


def draw(slug: str, item: dict) -> str:
    rows = "".join(
        f'<tr class="{"sub" if r.get("sub") else ""}"><th>{html.escape(r["label"])}</th><td>{html.escape(r["value"])}</td></tr>'
        for r in item["rows"]
    )
    note = f'<p class="note">{html.escape(item["allergen"])}</p>' if item.get("allergen") else ""
    page = PAGE.format(
        size=36 if len(item["rows"]) <= 9 else 33, logo=LOGO, name=html.escape(item["name"]),
        per=html.escape(item["per"]), rows=rows, note=note,
    )
    with tempfile.TemporaryDirectory() as tmp:
        src, shot = Path(tmp, "t.html"), Path(tmp, "t.png")
        src.write_text(page)
        subprocess.run(
            [CHROME, "--headless=new", f"--user-data-dir={tmp}/p", "--hide-scrollbars", "--window-size=1000,1000",
             "--virtual-time-budget=6000", f"--screenshot={shot}", src.as_uri()],
            check=True, capture_output=True, timeout=60,
        )
        out = MEDIA / slug / "nutrition.webp"
        subprocess.run(["cwebp", "-quiet", "-q", "90", str(shot), "-o", str(out)], check=True)
    return slug


def main() -> None:
    tables = json.loads((ROOT / "src/content/nutrition.json").read_text())
    want = sys.argv[1:] or [s for s in tables if (MEDIA / s).is_dir()]
    with ThreadPoolExecutor(3) as pool:
        for slug in pool.map(lambda s: draw(s, tables[s]), want):
            print("  ✓", slug)
    print(f"{len(want)} pictures")


if __name__ == "__main__":
    main()
