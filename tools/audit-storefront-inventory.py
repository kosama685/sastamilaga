#!/usr/bin/env python3
"""Inventory checked-in storefront sources without executing scripts or fetching media."""

import argparse
import csv
import gzip
import json
import re
import subprocess
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict, deque
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit, quote
from zipfile import ZIP_DEFLATED, ZipFile

from lxml import html


ROOT = Path(__file__).resolve().parents[1]
SITE = "https://sastamilaga.com"
NONPUBLIC = {".github", "assets", "backup", "partials", "tools", "workers", "wordpress",
             "docs", "reports", "staging", "private", "apps-script", "data"}
WRAPPERS = {"header", "nav", "main", "article", "aside", "section", "footer", "dialog", "details"}


def source(relative):
    return (ROOT / relative).read_text(encoding="utf-8-sig")


def js_value(relative, marker):
    return json.JSONDecoder().raw_decode(source(relative).split(marker, 1)[1].lstrip())[0]


def table(handle, columns):
    handle.write("| " + " | ".join(columns) + " |\n")
    handle.write("|" + "|".join("---" for _ in columns) + "|\n")


def row(handle, values):
    cells = [str(value if value is not None else "").replace("|", "&#124;").replace("\n", " ")
             for value in values]
    handle.write("| " + " | ".join(cells) + " |\n")


def sitemap_inventory():
    maps, memberships, alternates = {}, defaultdict(list), defaultdict(set)
    pending = ["sitemap_index.xml"]
    while pending:
        file = pending.pop()
        if file in maps:
            continue
        tree = ET.fromstring(source(file))
        maps[file] = len(tree)
        for entry in tree:
            loc = entry.findtext("{*}loc")
            if not loc or urlsplit(loc).netloc != "sastamilaga.com":
                continue
            if entry.tag.endswith("}sitemap"):
                pending.append(urlsplit(loc).path.lstrip("/"))
            else:
                memberships[loc].append(file)
                alternates[loc].update((x.get("hreflang"), x.get("href")) for x in entry.findall("{*}link")
                                       if x.get("rel") == "alternate")
    return maps, memberships, alternates


def route(file):
    if file == "index.html":
        return "/"
    if file.endswith("/index.html"):
        return "/" + file.removesuffix("index.html")
    return "/" + file


def family(file):
    if file == "index.html":
        return "Home"
    if file.startswith("c/global/"):
        return "Global categories"
    if file.startswith("c/"):
        return "Local categories"
    if file.startswith("p/"):
        return "Local products"
    return file.split("/", 1)[0] if "/" in file else "Root-level routes"


def json_nodes(data):
    if isinstance(data, list):
        for entry in data:
            yield from json_nodes(entry)
    if isinstance(data, dict):
        yield data
        yield from json_nodes(data.get("@graph", []))


def audit_html(file, expected, published, sitemap_alternates, wrappers, links, gaps):
    doc = html.document_fromstring((ROOT / file).read_bytes(), parser=html.HTMLParser(encoding="utf-8"))
    title = doc.xpath("normalize-space(string(//head/title))")
    description = doc.xpath("//head/meta[translate(@name,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')='description']/@content")
    canonical = doc.xpath("//head/link[@rel='canonical']/@href")
    robots = doc.xpath("//head/meta[@name='robots']/@content")
    headings, images, types, invalid = Counter(), Counter(), Counter(), 0
    product = None
    alternates = set()
    base = doc.xpath("string(//head/base/@href)")
    base = urljoin(expected, base) if base else expected
    for ix, element in enumerate(doc.iter()):
        tag = element.tag
        if not isinstance(tag, str):
            continue
        attributes = element.attrib
        if tag in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            headings[tag] += 1
        if tag == "img":
            images["total"] += 1
            images["no alt"] += "alt" not in attributes
            images["empty alt"] += attributes.get("alt") == ""
            images["no dimensions"] += not all(attributes.get(k) for k in ("width", "height"))
        if tag == "script" and attributes.get("type") == "application/ld+json" and (element.text or "").strip():
            try:
                for node in json_nodes(json.loads(element.text)):
                    schema = node.get("@type", [])
                    schema = [schema] if isinstance(schema, str) else schema
                    types.update(x for x in schema if isinstance(x, str))
                    if "Product" in schema and product is None:
                        product = node
            except (ValueError, TypeError):
                invalid += 1
        if tag == "link" and attributes.get("rel") == "alternate" and attributes.get("hreflang"):
            alternates.add((attributes.get("hreflang"), attributes.get("href")))
        if tag == "a" and attributes.get("href"):
            href = attributes["href"]
            if not href.startswith(("#", "javascript:", "mailto:", "tel:", "data:")):
                try:
                    target = urlsplit(urljoin(base, href))
                    if target.netloc == "sastamilaga.com":
                        links.add(unquote(target.path))
                except ValueError:
                    gaps.append("malformed internal link")
        if tag in WRAPPERS or attributes.get("id") or attributes.get("role") in {"tab", "tabpanel", "dialog", "navigation"} or (
            tag == "div" and attributes.get("class")
        ):
            wrappers.writerow((file, ix, tag, attributes.get("id"), attributes.get("class"),
                               attributes.get("role"), "hidden" in attributes))
    desc = description[0] if description else ""
    if not title:
        gaps.append("missing title")
    elif not 50 <= len(title) <= 60:
        gaps.append("title outside 50–60")
    if not desc.strip():
        gaps.append("missing description")
    elif not 140 <= len(desc) <= 160:
        gaps.append("description outside 140–160")
    if len(description) > 1:
        gaps.append("multiple descriptions")
    if published and canonical != [expected]:
        gaps.append("sitemap canonical mismatch")
    if published and any("noindex" in v.lower() for v in robots):
        gaps.append("sitemap noindex")
    if headings["h1"] != 1:
        gaps.append("raw H1 count")
    if images["no alt"]:
        gaps.append("missing alt attribute")
    if images["no dimensions"]:
        gaps.append("image dimensions need review")
    if not types:
        gaps.append("no static schema type")
    if types["WebSite"] > 1:
        gaps.append("duplicate WebSite")
    if invalid:
        gaps.append("invalid JSON-LD")
    if sitemap_alternates and alternates != sitemap_alternates:
        gaps.append("HTML/sitemap hreflang difference")
    social = set(doc.xpath("//head/meta/@property") + doc.xpath("//head/meta/@name"))
    if published and not {"og:title", "og:description", "og:image", "twitter:card", "twitter:image"} <= social:
        gaps.append("incomplete social tags")
    markdown = (ROOT / (file + ".md")).is_file() or (ROOT / file).with_suffix(".md").is_file()
    if published and not markdown:
        gaps.append("no matching Markdown path")
    return title, desc, canonical, robots, headings, images, types, invalid, alternates, markdown, product


def inventory(output):
    output.mkdir(parents=True, exist_ok=True)
    files = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode("utf-8").split("\0")
    files = {x for x in files if x and (ROOT / x).is_file()}
    maps, memberships, alternates = sitemap_inventory()
    published = {unquote(urlsplit(u).path): u for u in memberships}
    all_html = sorted(x for x in files if x.lower().endswith((".html", ".htm")) and "/node_modules/" not in x)
    all_routes = {route(x): x for x in all_html if x.split("/")[0] not in NONPUBLIC}
    all_routes.update({"/" + file: file for file in files})
    gaps_total = Counter()
    source_gaps = defaultdict(list)
    titles, descriptions, links = defaultdict(list), defaultdict(list), {}
    local_offers = {}
    rows = []
    with gzip.open(output / "layout-wrappers.tsv.gz", "wt", encoding="utf-8", newline="") as layouts:
        wrappers = csv.writer(layouts, delimiter="\t")
        wrappers.writerow(["file", "DOM preorder index", "tag", "id", "class", "role", "hidden attribute"])
        for file in all_html:
            path = route(file)
            expected = published.get(path, SITE + path)
            gaps, targets = [], set()
            try:
                t, d, canon, robots, headings, images, kinds, invalid, langs, md, offer = audit_html(
                    file, expected, path in published, alternates[expected], wrappers, targets, gaps)
            except (ValueError, OSError) as error:
                source_gaps["parse failure"].append((file, str(error)))
                continue
            if path in published:
                links[path] = targets
                if t:
                    titles[t.casefold()].append(file)
                if d.strip():
                    descriptions[d.strip().casefold()].append(file)
                gaps_total.update(set(gaps))
            if offer and file.startswith("p/") and offer.get("sku"):
                local_offers[str(offer["sku"])] = canon[0] if canon else expected
            rows.append([path, file, family(file), "yes" if path in published else "no", t, len(d), ", ".join(canon),
                         ", ".join(robots), headings["h1"], headings["h2"], ", ".join(kinds), images["total"],
                         images["no alt"], images["empty alt"], images["no dimensions"], len(targets),
                         len(langs), "yes" if md else "no", "; ".join(sorted(set(gaps)))])

    # Static graph only. Runtime chrome/catalog links and Worker URLs are not
    # classified as broken by this check.
    missing_targets = Counter(x for targets in links.values() for x in targets
                              if x not in all_routes and x.rstrip("/") + "/" not in all_routes)
    queue = deque([("/", 0)])
    visited = {}
    while queue:
        path, depth = queue.popleft()
        if path in visited:
            continue
        visited[path] = depth
        if depth < 3:
            queue.extend((x, depth + 1) for x in links.get(path, ()))

    with (output / "routes.md").open("w", encoding="utf-8") as out:
        out.write("# HTML and route matrix\n\n")
        table(out, ["Route candidate", "Source", "Family", "In sitemap", "Title", "Description chars", "Canonical",
                    "Robots", "H1", "H2", "Schema", "Images", "Missing alt", "Empty alt", "No dimensions",
                    "Static internal targets", "Head alternates", "Markdown", "Findings"])
        for item in rows:
            row(out, item)
    with (output / "technical-gaps.md").open("w", encoding="utf-8") as out:
        out.write("# Technical gaps\n\n## Repeated sitemap titles and descriptions\n\n")
        table(out, ["Field", "Repeated text", "Sources"])
        for field, counts in [("Title", titles), ("Description", descriptions)]:
            for value, pages in counts.items():
                if len(pages) > 1:
                    row(out, [field, value, ", ".join(pages)])
        out.write("\n## Internal targets unresolved by static files\n\n")
        table(out, ["Path", "Referring sitemap pages"])
        for path, count in missing_targets.most_common():
            row(out, [path, count])
        out.write("\n## Sitemap alternates without a reciprocal entry in the captured XML\n\n")
        table(out, ["Page", "Language", "Target"])
        for page, peers in sorted(alternates.items()):
            for lang, target in sorted(peers):
                if lang != "x-default" and target and target != page and not any(x[1] == page for x in alternates.get(target, ())):
                    row(out, [page, lang, target])
        if source_gaps:
            out.write("\n## Parse failures\n\n")
            for file, error in source_gaps["parse failure"]:
                row(out, [file, error])

    with gzip.open(output / "source-files.tsv.gz", "wt", encoding="utf-8") as out:
        out.write("file\textension\tbytes\n")
        for file in sorted(files):
            out.write(f"{file}\t{Path(file).suffix}\t{(ROOT / file).stat().st_size}\n")

    local = js_value("assets/data/products-lite.js", "window.SASTA_PRODUCTS=")
    supplier = js_value("data/cj/manifest.js", "window.SM_CJ=")
    channels = js_value("data/livetv/channels.js", "window.SM_LIVETV=")
    provider_registry = json.loads(source("data/livetv/source-registry.json"))
    with (output / "categories.md").open("w", encoding="utf-8") as out:
        out.write("# Local taxonomy paths and supplier categories\n\n")
        table(out, ["Basket", "Group or taxonomy path", "Slug", "Name", "Source records"])
        for category, count in sorted(Counter(p.get("path") or p.get("m") or "" for p in local).items()):
            row(out, ["Local", category, "", "", count])
        for item in supplier["cats"]:
            row(out, ["CJ snapshot", item["g"], item["s"], item["n"], item["c"]])
    with (output / "local-products.md").open("w", encoding="utf-8") as out:
        out.write("# Local catalog records\n\nPrices and stock are snapshot values. Canonicals are read from matching static Product schema by SKU.\n\n")
        table(out, ["ID", "SKU", "Slug", "Title", "Category", "Currency", "Price", "Stock", "Video", "Static canonical"])
        for p in local:
            row(out, [p.get("id"), p.get("sku"), p.get("h"), p.get("n"), p.get("path"), "PKR",
                      p.get("sp"), p.get("stock"), bool(p.get("vids")), local_offers.get(str(p.get("sku")), "")])
    supplier_count = 0
    with ZipFile(output / "supplier-products-markdown.zip", "w", compression=ZIP_DEFLATED) as archive:
        from io import StringIO
        for entry in supplier["cats"]:
            slug = entry["s"]
            path = ROOT / f"data/cj/c/{slug}.js"
            if not path.is_file():
                continue
            lines = json.JSONDecoder().raw_decode(path.read_text(encoding="utf-8").split(",", 1)[1].lstrip())[0]
            out = StringIO()
            out.write(f"# {entry['n']}\n\nUSD prices are estimates. No live stock or delivery was verified.\n\n")
            table(out, ["Supplier ID", "SKU", "Title", "Category", "Currency", "Estimate", "Stock", "Video", "Product route"])
            for p in lines:
                row(out, [p[0], p[1], p[2], slug, "USD", p[3], "Unverified", bool(p[6]),
                          f"{SITE}/global-shop/p/{quote(str(p[0]))}/"])
            archive.writestr(f"{slug}.md", out.getvalue())
            supplier_count += len(lines)
    with (output / "channels.md").open("w", encoding="utf-8") as out:
        out.write("# Channel and media inventory\n\nStatuses are from the repository snapshot. Rights are governed by broadcasters and region. No streams were fetched.\n\n")
        table(out, ["Channel", "ID", "Region", "Category", "Provider", "Snapshot source status", "Source count"])
        for ch in channels["items"]:
            sources = ch.get("sources", [])
            providers = sorted({str(s.get("provider") or "Unspecified") for s in sources})
            statuses = sorted({str(s.get("status") or "Unknown") for s in sources})
            row(out, [ch.get("name"), ch.get("id"), ch.get("country"), ch.get("group"), ", ".join(providers),
                      ", ".join(statuses) or "No public source in snapshot", len(sources)])
        out.write("\n## Catalog source providers\n\n")
        table(out, ["Upstream public catalog", "Snapshot status", "Records"])
        for p in provider_registry.get("catalogueSources", []):
            row(out, [p.get("url"), p.get("status"), p.get("entries")])

    summary = {
        "sourceFiles": len(files), "htmlDocuments": len(all_html), "parsedHtmlDocuments": len(rows),
        "sitemapFiles": len(maps), "sitemapUrls": len(memberships),
        "sitemapPathsWithoutStaticFile": sorted(set(published) - set(all_routes)),
        "sitemapPagesReachedInThreeStaticClicks": len(set(visited) & set(published)),
        "unresolvedStaticTargetPaths": len(missing_targets), "sitemapGapCounts": dict(gaps_total),
        "duplicateSitemapTitleGroups": sum(len(x) > 1 for x in titles.values()),
        "duplicateSitemapDescriptionGroups": sum(len(x) > 1 for x in descriptions.values()),
        "localProductRecords": len(local), "localSkuCanonicals": len(local_offers),
        "supplierGroups": len(supplier["groups"]), "supplierCategories": len(supplier["cats"]),
        "supplierManifestRecords": supplier["total"], "supplierShardRecords": supplier_count,
        "channelRecords": len(channels["items"]), "channelSnapshot": channels["snapshot"],
    }
    (output / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    with (output / "INDEX.md").open("w", encoding="utf-8") as out:
        out.write("# Storefront inventory\n\n")
        for file in ["routes.md", "categories.md", "local-products.md", "supplier-products-markdown.zip",
                     "channels.md", "layout-wrappers.tsv.gz", "source-files.tsv.gz", "technical-gaps.md", "summary.json"]:
            out.write(f"- [{file}]({file})\n")
        out.write("\n## Sitemap coverage\n\n")
        table(out, ["Sitemap file", "Entries"])
        for file, count in sorted(maps.items()):
            row(out, [file, count])
        out.write("\n## Scope of verification\n\n")
        out.write("HTML checks use the source DOM before JavaScript. Titles and descriptions outside the requested bands are review findings. "
                  "Image dimensions can come from CSS. Empty alt text can be appropriate for decoration. "
                  "Static-only link reachability excludes runtime navigation and edge routes. A URL in a sitemap does not prove Google indexed it. "
                  "The source file ledger includes the checked-in data and scripts. Its path entries do not imply every script branch ran.\n")
    print(json.dumps(summary, ensure_ascii=True))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    inventory(parser.parse_args().output.resolve())
