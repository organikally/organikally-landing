#!/usr/bin/env python3
"""Add explainer videos that are kept in our storage: writes src/content/videos.json and copies only the posters here.

Usage: python3 scripts/add-videos.py <explainers folder> <uploaded date-time> 11 12 13 ...
Run it after the videos are in storage. Each video address is checked before the page data is changed.
"""
import hashlib, json, pathlib, shutil, subprocess, sys, urllib.request

SRC = pathlib.Path(sys.argv[1])
UPLOADED = sys.argv[2]
ROOT = pathlib.Path(__file__).resolve().parent.parent
STORE = 'https://organikaly.s3.ap-south-1.amazonaws.com/organikaly/explainers/'
DATA = ROOT / 'src/content/videos.json'
data = json.loads(DATA.read_text())
for n in sys.argv[3:]:
    meta = json.loads((SRC / 'out' / n / 'page.json').read_text())
    poster = SRC / 'out' / n / meta['poster']
    url = STORE + meta['video']
    with urllib.request.urlopen(urllib.request.Request(url, method='HEAD'), timeout=30) as r:
        assert r.status == 200 and r.headers['Content-Type'] == 'video/mp4' and int(r.headers['Content-Length']) == meta['bytes'], url
    slug = meta['path'].strip('/').split('/')[-1]
    name = f'{slug}-{hashlib.sha256(poster.read_bytes()).hexdigest()[:8]}.webp'
    old = data.get(meta['path'], {}).get('poster')
    if old and old != name:
        (ROOT / 'public/media/explainers' / old).unlink(missing_ok=True)
    shutil.copyfile(poster, ROOT / 'public/media/explainers' / name)
    data[meta['path']] = {'title': meta['title'], 'description': meta['description'], 'video': url, 'poster': name,
                          'seconds': meta['seconds'], 'uploaded': UPLOADED, 'transcript': meta['transcript']}
    print(n, meta['path'])
DATA.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
