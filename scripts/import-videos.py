#!/usr/bin/env python3
"""Copy finished explainer videos and posters into the site and write src/content/videos.json.

Usage: python3 scripts/import-videos.py <folder holding out/NN>
File names carry a short hash of the content, because /media is cached for a year.
"""
import hashlib, json, pathlib, shutil, subprocess, sys

SRC = pathlib.Path(sys.argv[1])
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/media/explainers'
UPLOADED = '2026-12-27T12:00:00+05:30'  # set to the day the videos go live

VIDEOS = [
    ('01-hi', '/answers/how-to-identify-pure-mustard-oil-at-home/', 'Can you check mustard oil purity at home?',
     'Which kitchen tests give a hint, which ones tell you nothing, why argemone oil needs a lab test, and what to check on the pack before you buy.'),
    ('02', '/journal/what-is-kachi-ghani-mustard-oil/', 'What is kachi ghani mustard oil?',
     'How mustard seed is cleaned, pressed slowly, settled and filtered, how refined oil is made differently, and what to read on the label.'),
    ('03', '/journal/is-mustard-oil-banned-in-the-us/', 'Is mustard oil banned in the US?',
     'Why bottles in the US say "For external use only", what erucic acid is, and how the rules differ in India, Europe and the US.'),
    ('04', '/guides/how-to-store-mustard-oil/', 'How to store mustard oil',
     'Five rules for keeping mustard oil away from heat, light, air and water, how to tell by smell that it has gone off, and why it turns cloudy in winter.'),
    ('05', '/compare/atta-vs-maida/', 'Atta vs maida: what is the difference?',
     'What each flour keeps from the wheat grain, how fibre and protein compare per 100 g, which dishes suit each, and how to tell them apart at home.'),
    ('06', '/guides/what-is-chakki-atta/', 'What is chakki atta?',
     'How two stones grind the whole wheat grain, why chakki atta looks light brown, why it goes stale sooner, and what to read on the pack.'),
    ('07', '/guides/what-is-sharbati-atta/', 'What is sharbati atta?',
     'Where sharbati wheat grows, what the grain looks like, how much water the dough needs, which breads it suits, and why the ingredients list matters.'),
    ('08', '/guides/what-is-makhana/', 'What is makhana?',
     'The pond plant makhana comes from, how the seed is dried, roasted and popped, why it is not lotus seed, and how to eat and store it.'),
    ('09', '/guides/haldi-powder-purity-tests-at-home/', 'Six haldi checks you can do at home',
     'What the water, lemon, smell, touch, warm oil and label checks can hint at, and why only a lab can find lead in turmeric.'),
    ('10', '/guides/what-is-desi-khand/', 'What is desi khand?',
     'How sugarcane juice becomes khand, how it differs from refined sugar under FSSAI rules, how to use it, and why it still counts as sugar.'),
]

OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.iterdir():
    old.unlink()
data = {}
for folder, path, title, description in VIDEOS:
    slug = path.strip('/').split('/')[-1]
    d = SRC / 'out' / folder
    mp4, poster, text = (next(d.glob(p)) for p in ('*-720.mp4', '*-poster.webp', '*-transcript.txt'))
    names = {}
    for key, f in (('video', mp4), ('poster', poster)):
        names[key] = f'{slug}-{hashlib.sha256(f.read_bytes()).hexdigest()[:8]}{f.suffix}'
        shutil.copyfile(f, OUT / names[key])
    seconds = float(subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(mp4)]))
    data[path] = {'title': title, 'description': description, **names, 'seconds': round(seconds),
                  'uploaded': UPLOADED, 'transcript': [p.strip() for p in text.read_text().split('\n\n') if p.strip()]}
(ROOT / 'src/content/videos.json').write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
print(len(data), 'videos,', round(sum(f.stat().st_size for f in OUT.iterdir()) / 1e6, 1), 'MB')
