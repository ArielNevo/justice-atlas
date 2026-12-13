"""ממיר את הציורים ב-art/out ל-webp בתיקיית public. מדלג על דיוקן 30 (זיהוי ראשוני בלבד)."""
import pathlib, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'art' / 'out'
SKIP = {'managers/30.png'}
JOBS = [('managers', ROOT / 'data' / 'media' / 'people', 640, 82), ('scenes', ROOT / 'public' / 'art' / 'scenes', 1680, 80), ('rights', ROOT / 'public' / 'art' / 'rights', 900, 80), ('domains', ROOT / 'public' / 'art' / 'domains', 900, 80)]

n = 0
for sub, dest, size, q in JOBS:
    dest.mkdir(parents=True, exist_ok=True)
    for src in sorted((OUT / sub).glob('*.png')):
        if f'{sub}/{src.name}' in SKIP:
            continue
        dst = dest / (src.stem + '.webp')
        if dst.exists() and dst.stat().st_mtime > src.stat().st_mtime:
            continue
        im = Image.open(src).convert('RGB')
        im.thumbnail((size, size), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=q, method=6)
        n += 1
        print(dst.relative_to(ROOT), im.size, dst.stat().st_size // 1024, 'KB')
# ציורי הזכויות בדף הפתיחה: גרסה קטנה, כדי שהכניסה לאתר תישאר קלה
thumbs = ROOT / 'public' / 'art' / 'rights' / 'thumb'
thumbs.mkdir(exist_ok=True)
for src in sorted((ROOT / 'public' / 'art' / 'rights').glob('*.webp')):
    dst = thumbs / src.name
    if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
        im = Image.open(src).convert('RGB')
        im.thumbnail((340, 340), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=78, method=6)
        n += 1
print('converted', n)
