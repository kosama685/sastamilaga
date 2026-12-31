#!/usr/bin/env python3
"""Reconcile verified sitemap alternates and fill social tags from the same page."""

import argparse
import csv
import html as entities
import re
import runpy
from collections import Counter
from pathlib import Path
from urllib.parse import unquote, urlsplit

from lxml import html


AUDIT = runpy.run_path(str(Path(__file__).with_name("audit-storefront-inventory.py")))
ROOT, SITE = AUDIT["ROOT"], AUDIT["SITE"]
HOME_ROUTE = SITE + "/"
END_HEAD = re.compile(br"</head\s*>", re.IGNORECASE)
UNNAMED_WEBSITE = re.compile(
    br'(<script id="ld-dynamic" type="application/ld\+json">)'
    br'\{"@context":"https://schema\.org","@type":"WebSite","url":"https://sastamilaga\.com/","name":"Sasta Milaga"\}'
    br'(</script>)'
)


def source_file(url):
    path = unquote(urlsplit(url).path).lstrip("/")
    return ROOT / (path + "index.html" if not path or path.endswith("/") else path)


def read_head(data):
    match = END_HEAD.search(data)
    if not match:
        return None, data, b""
    head, body = data[:match.start()], data[match.start():]
    doc = html.document_fromstring(head, parser=html.HTMLParser(encoding="utf-8"))
    return doc, head, body


def values(doc):
    canonicals = doc.xpath("//link[@rel='canonical']/@href")
    blocked = any("noindex" in x.lower() for x in doc.xpath("//meta[@name='robots']/@content"))
    return canonicals, blocked


def run(write, report):
    _, pages, alternates = AUDIT["sitemap_inventory"]()
    count = Counter()
    valid_peers = set()
    for url, links in list(alternates.items()):
        if not links or url not in pages:
            continue
        doc, _, _ = read_head(source_file(url).read_bytes())
        if doc is not None and values(doc) == ([url], False):
            valid_peers.add(url)
    with report.open("w", encoding="utf-8", newline="") as stream:
        output = csv.writer(stream)
        output.writerow(["URL", "source", "result"])
        for url in pages:
            file = source_file(url)
            relative = file.relative_to(ROOT).as_posix()
            if not file.is_file():
                output.writerow([url, relative, "missing source"])
                count["missing source"] += 1
                continue
            data = file.read_bytes()
            doc, head, body = read_head(data)
            if doc is None or values(doc) != ([url], False):
                output.writerow([url, relative, "canonical or indexability requires review"])
                count["canonical or indexability requires review"] += 1
                continue
            additions = []
            changes = []
            occupied = {}
            for element in doc.xpath("//link[@rel='alternate'][@hreflang]"):
                occupied.setdefault(element.get("hreflang").lower(), set()).add(element.get("href"))
            links = alternates[url]
            reciprocal = links and all(
                lang and target in valid_peers and (target == url or lang == "x-default" or
                any(href == url for _, href in alternates[target])) for lang, target in links
            )
            conflict = any(lang and lang.lower() in occupied and occupied[lang.lower()] != {target}
                           for lang, target in links)
            if reciprocal and not conflict:
                missing = [(lang, target) for lang, target in sorted(links) if lang.lower() not in occupied]
                for lang, target in missing:
                    additions.append(f'<link rel="alternate" hreflang="{entities.escape(lang)}" href="{entities.escape(target)}">')
                if missing:
                    changes.append(f"added {len(missing)} reciprocal hreflang tags")
                    count["hreflang pages"] += 1
            elif links and (conflict or not reciprocal):
                output.writerow([url, relative, "hreflang group requires review"])
                count["hreflang group requires review"] += 1

            properties = {x.get("property"): x.get("content", "").strip() for x in doc.xpath("//meta[@property]")}
            names = {x.get("name"): x.get("content", "").strip() for x in doc.xpath("//meta[@name]")}
            image = properties.get("og:image", "")
            if urlsplit(image).scheme == "https" and urlsplit(image).netloc:
                filled = []
                for key, value in [
                    ("twitter:card", "summary_large_image"), ("twitter:image", image),
                    ("twitter:title", properties.get("og:title") or doc.xpath("normalize-space(string(//title))")),
                    ("twitter:description", properties.get("og:description") or names.get("description")),
                ]:
                    if key not in names and value:
                        additions.append(f'<meta name="{key}" content="{entities.escape(value)}">')
                        filled.append(key)
                if filled:
                    changes.append("filled " + ", ".join(filled))
                    count["social pages"] += 1
            if url == HOME_ROUTE and b"https://sastamilaga.com/#website" in head:
                head, removed = UNNAMED_WEBSITE.subn(br"\1\2", head, count=1)
                if removed:
                    changes.append("removed redundant WebSite from dynamic schema slot")
                    count["duplicate WebSite removed"] += 1

            if changes:
                newline = b"\r\n" if b"\r\n" in data[:1200] else b"\n"
                inserted = newline.join(x.encode("utf-8") for x in additions)
                updated = head + (inserted + newline if inserted else b"") + body
                assert updated.endswith(body), "body changed"
                if write:
                    file.write_bytes(updated)
                output.writerow([url, relative, "; ".join(changes)])
                count["changed documents"] += 1
    print(dict(count))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    parser.add_argument("report", type=Path)
    args = parser.parse_args()
    args.report.parent.mkdir(parents=True, exist_ok=True)
    run(args.write, args.report)
