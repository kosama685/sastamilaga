#!/usr/bin/env python3
"""Re-encode genuine product photos that Google Merchant cannot take as-is (.jfif, .avif, extension-less) into real JPEG files.

    python -I tools/merchant-image-rehost.py artifacts/merchant-rehost-todo.json

Input: {"<product id>": ["<original photo URL>", ...]} written by build-merchant-feed.mjs.
Output: feeds/images/<id>-<n>.jpg (decoded and re-encoded, not renamed) and feeds/images/manifest.json.
Only the product's own gallery photos are used. A photo is skipped if it does not decode or is under 100 px on a side."""
import hashlib, io, json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'feeds', 'images')
UA = 'Mozilla/5.0 (compatible; Googlebot-Image/1.0)'
os.makedirs(OUT, exist_ok=True)
try:
    import pillow_avif  # noqa: F401  (older Pillow builds)
except Exception:
    pass


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    if len(data) > 40_000_000:
        raise ValueError('original larger than 40 MB')
    return data


def to_jpeg(data):
    im = Image.open(io.BytesIO(data))
    im.load()
    if min(im.size) < 100:
        raise ValueError('under 100 px')
    if im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info):
        im = im.convert('RGBA')
        bg = Image.new('RGB', im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[3])
        im = bg
    else:
        im = im.convert('RGB')
    if max(im.size) > 1600:  # plenty for Merchant Center (500 px minimum, 64 MP maximum) and keeps the repository small
        im.thumbnail((1600, 1600), Image.LANCZOS)
    for q in (88, 82, 76):
        buf = io.BytesIO()
        im.save(buf, 'JPEG', quality=q, optimize=True)
        if buf.tell() < 14_000_000:
            return buf.getvalue(), im.size
    raise ValueError('cannot get under 14 MB')


def work(item):
    pid, urls = item
    safe = re.sub(r'[^A-Za-z0-9_-]', '_', pid)
    names, seen, report = [], set(), []
    for u in urls:
        if len(names) >= 10:
            break
        try:
            jpg, size = to_jpeg(fetch(u))
            h = hashlib.sha1(jpg).hexdigest()
            if h in seen:
                continue
            seen.add(h)
            name = f'{safe}-{len(names) + 1}.jpg'
            with open(os.path.join(OUT, name), 'wb') as f:
                f.write(jpg)
            names.append(name)
            report.append({'name': name, 'source': u, 'size': size})
        except Exception as e:  # noqa: BLE001
            report.append({'source': u, 'error': str(e)[:120]})
    return pid, names, report


def main():
    todo = json.load(open(sys.argv[1], encoding='utf8'))
    manifest_path = os.path.join(OUT, 'manifest.json')
    manifest = json.load(open(manifest_path, encoding='utf8')) if os.path.exists(manifest_path) else {}
    with ThreadPoolExecutor(8) as ex:
        for pid, names, report in ex.map(work, todo.items()):
            if names:
                manifest[pid] = {'main': names[0], 'extras': names[1:], 'sources': report}
            else:
                print('no usable photo for', pid, report)
    json.dump(manifest, open(manifest_path, 'w', encoding='utf8'), indent=1)
    print('re-encoded products:', len(manifest), 'files:', len([f for f in os.listdir(OUT) if f.endswith('.jpg')]))


if __name__ == '__main__':
    main()
