#!/usr/bin/env python3
"""8 second jar commercials for the snack range, on Vertex AI (Veo 3.1, ADC login).

Two 4 second shots per product, joined with a hard cut, taken from the reference film:
  A  warm kitchen, the jar lifts into a dark green world with a ring of gold light
     (starts on <slug>/video-open.png)
  B  slow-motion close-up of the snack landing in a bowl, pull back to the jar on a
     marble plinth (starts on <slug>/video-macro.png, ends on <slug>/video-close.png)
The start and end pictures carry the real label, which keeps it right in the film.

    ../.venv-imagegen/bin/python scripts/gen-snack-videos.py --only roasted-makhana-mint-70g
    ../.venv-imagegen/bin/python scripts/gen-snack-videos.py            # missing ones only
"""
from __future__ import annotations

import argparse
import os
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "media-work" / "products"
MODEL = "veo-3.1-generate-001"

MAKHANA = "round puffed off-white makhana (popped lotus seeds)"
# slug -> (what is in the jar, what drifts down with it)
SNACKS = {
    "roasted-makhana-mint-70g": (MAKHANA + " flecked with green mint", "tiny torn mint leaves"),
    "roasted-makhana-peri-peri-70g": ("round puffed makhana (popped lotus seeds) thickly coated in orange-red peri peri spice", "fine red chilli flakes"),
    "roasted-makhana-cream-onion-70g": (MAKHANA + " dusted with pale cream seasoning", "thin green spring onion rings"),
    "beetroot-chips-150g": ("thin crinkled deep-red beetroot chips", "small beetroot crumbs"),
    "broccoli-chips-150g": ("small dried crispy green broccoli florets with green stems", "tiny green broccoli crumbs"),
    "mix-veg-chips-150g": ("thin crisp red beetroot, orange carrot and green spinach chips", "small colourful vegetable crumbs"),
    "multi-millets-chips-150g": ("thin crisp golden-brown millet chips", "tiny golden millet grains"),
}

LOOK = "Premium food commercial, photorealistic, 24fps, shallow depth of field, smooth slow motion. "
KEEP = (" The jar is one solid sealed clear jar with a gold lid, always full to the top. Its printed label stays exactly as in the "
        "given picture: same words, logo and colours, sharp, unchanged, facing the camera.")
SHOTS = {
    "a": LOOK + """One continuous shot. The camera pulls back slowly and steadily for the whole shot, so the jar gets smaller and always stays whole and centred, with empty space above the lid.
[00:00-00:01] A bright warm kitchen in soft morning window light, the jar on the table.
[00:01-00:04] The jar rises a little off the table by itself, as if weightless, and hovers in the middle of the frame, tilting gently to one side and back. The kitchen darkens into a very dark, deep forest-green world with blurred leaves and soft light beams, as a soft gradual change of the background only; there is one jar, always solid, never fading or doubled. Loose {snack} drift in from outside the frame and float weightlessly around the hovering jar; the jar itself stays closed and completely full to the lid. A thin ribbon of golden light draws one full ring around the jar, passing behind it and in front of its lower half, shedding fine gold sparks. The shot ends on the hovering jar, whole and centred in the green world.""" + KEEP +
    " Audio: a soft airy whoosh and a delicate shimmer as the gold light passes. No music, no voice.",
    "b": LOOK + """One continuous shot. It opens on a macro close-up of a dark ceramic bowl heaped with {snack} against a dark green background. A single piece falls from above and lands on the heap; a few pieces bounce softly and {extra} scatter in the air. Then the camera physically pulls back in one unbroken move. The jar has been standing just outside the right edge of the frame all along and slides into view, solid from the first moment, on a round cream marble plinth beside the bowl. The bowl stays just as full, dark green leaves behind, a few last pieces falling gently around it. The camera settles and holds still on the jar.""" + KEEP +
    " Audio: a crisp light crunchy patter as the pieces land, quiet airy room tone. No music, no voice.",
}

NEGATIVE = ("hands, fingers, people, subtitles, captions, added text, watermark, changing label, warped lettering, second jar, "
            "dissolve, crossfade, ghosting, double exposure, circular wipe, iris transition, open jar, empty jar, half-empty jar, food leaving the jar, jar leaving the frame, cropped jar, jar fading or turning transparent, silver lid")


def main() -> None:
    import google.auth
    from google import genai
    from google.genai import types

    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="comma-separated slugs")
    ap.add_argument("--shot", choices=["a", "b"], help="just one of the two shots")
    ap.add_argument("--force", action="store_true", help="make again even if the file exists")
    args = ap.parse_args()

    slugs = args.only.split(",") if args.only else list(SNACKS)
    # The project comes from the ADC login (gcloud auth application-default login).
    project = os.environ.get("GOOGLE_CLOUD_PROJECT") or google.auth.default()[1]
    print(f"project {project}, model {MODEL}", flush=True)
    client = genai.Client(vertexai=True, project=project, location="us-central1")

    def shoot(slug: str, shot: str) -> None:
        d = OUT / slug
        out = d / f"video-shot-{shot}.mp4"
        if out.exists() and not args.force:
            return
        first, last = ("video-open.png", None) if shot == "a" else ("video-macro.png", "video-close.png")
        img = lambda n: types.Image(image_bytes=(d / n).read_bytes(), mime_type="image/png")  # noqa: E731
        snack, extra = SNACKS[slug]
        for attempt in range(5):
            try:
                op = client.models.generate_videos(
                    model=MODEL, prompt=SHOTS[shot].format(snack=snack, extra=extra), image=img(first),
                    config=types.GenerateVideosConfig(
                        last_frame=img(last) if last else None, number_of_videos=1, duration_seconds=4,
                        aspect_ratio="16:9", resolution="1080p", generate_audio=True, negative_prompt=NEGATIVE,
                    ),
                )
                break
            except Exception as e:  # noqa: BLE001
                if "429" not in str(e) or attempt == 4:
                    print(f"x {slug} {shot}: {str(e)[:300]}", flush=True)
                    return
                time.sleep(45 * (attempt + 1))
        t0 = time.time()
        while not op.done:
            time.sleep(8)
            op = client.operations.get(op)
        vids = getattr(op.response, "generated_videos", None) if op.response else None
        if not vids:
            print(f"x {slug} {shot}: {op.error or getattr(op.response, 'rai_media_filtered_reasons', None)}", flush=True)
            return
        out.write_bytes(vids[0].video.video_bytes)
        print(f"+ {slug} shot {shot} in {int(time.time() - t0)}s", flush=True)

    todo = [(s, k) for s in slugs for k in ([args.shot] if args.shot else "ab")]
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(lambda t: shoot(*t), todo))
    for slug in slugs:
        a, b, ad = (OUT / slug / n for n in ("video-shot-a.mp4", "video-shot-b.mp4", "ad.mp4"))
        if a.exists() and b.exists():
            subprocess.run([
                "ffmpeg", "-v", "error", "-y", "-i", a, "-i", b, "-filter_complex",
                "[0:a]afade=t=out:st=3.75:d=0.25[x];[1:a]afade=t=in:d=0.1[y];[0:v][x][1:v][y]concat=n=2:v=1:a=1[v][o]",
                "-map", "[v]", "-map", "[o]", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", ad,
            ], check=True)
            print(f"= {slug}/ad.mp4", flush=True)


if __name__ == "__main__":
    main()
