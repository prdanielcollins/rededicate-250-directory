#!/usr/bin/env python3
"""Merge source/directory.kml with the companion sheet into data/directory.json.

Inputs (all local, no network):
  source/directory.kml          Google My Maps export (names, addresses, fields, colours)
  source/companion-sheet.xlsx   sheet structure: sections, header rows, row numbers
  source/companion-sheet.html   Google Sheets "Download > Web page" export of the same sheet;
                                unlike the xlsx it keeps every link inside a cell ([1] [2] [3])
  data/geocode.json             optional, {address: {lat, lng, precision}}
"""
import html
import json
import re
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent.parent
SHEET_URL = "https://docs.google.com/spreadsheets/d/1cwuV-dWkHsnetEerGuUDdu8VTqS-yqGfCEoI08qASXA/edit"
GID = 0  # the sheet's only tab; confirmed from the public htmlview
K = "{http://www.opengis.net/kml/2.2}"
X = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
STAMP = re.compile(r"\((\d{1,2}:\d{2}(?::\d{2})?)[);]")  # "(6:18:44)" or "(1:33:40; ..."
# Doubled apostrophes and a stray trailing quote, in both the KML and the sheet.
NAME_FIXES = {
    "\"The President''s Own\" United States Marine Band'": "\"The President's Own\" United States Marine Band",
}
# Inline links in the map description; tinyurl.com/395dp28p redirects to SHEET_URL.
INLINE_LINKS = {
    "freedom250.org": "Rededicate 250 website",
    "tinyurl.com": "Companion sheet",
    "www.youtube.com": "Fox 5 Washington DC livestream",
}
# The sheet's link and its visible stamp disagree here (t=10883 is 3:01:23). The link is
# kept (confirmed 2026-12-07), and the stamp shown in the quote is corrected to match it.
TIMESTAMP_OVERRIDES = {("Pastor Jonathan Falwell", "3:03:23"): 10883}


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"['.]", "", s)
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def tidy_name(s):
    s = s.strip()
    return NAME_FIXES.get(s, s)


def match_key(s):
    s = tidy_name(s).translate(str.maketrans("‘’“”", "''\"\""))
    return " ".join(s.split()).casefold()


def unwrap(url):
    u = urlparse(url)
    if u.netloc.endswith("google.com") and u.path == "/url":
        return parse_qs(u.query)["q"][0]
    return url


def stamp_seconds(stamp):
    secs = 0
    for part in stamp.split(":"):
        secs = secs * 60 + int(part)
    return secs


def col_index(letters):
    n = 0
    for ch in letters:
        n = n * 26 + ord(ch) - 64
    return n - 1


def read_kml():
    doc = ET.parse(ROOT / "source/directory.kml").getroot().find(K + "Document")
    folders = []
    for folder in doc.findall(K + "Folder"):
        marks = []
        for pm in folder.findall(K + "Placemark"):
            marks.append({
                "name": pm.findtext(K + "name"),
                "address": (pm.findtext(K + "address") or "").strip(),
                "color": "#" + pm.findtext(K + "styleUrl").rsplit("-", 1)[1],
                "fields": [{"label": d.get("name"), "value": (d.findtext(K + "value") or "").strip()}
                           for d in pm.iter(K + "Data")],
            })
        folders.append((folder.findtext(K + "name"), marks))
    return doc.findtext(K + "description"), folders


def read_intro(desc, video_url):
    intro, links, prev = [], [], ""
    for line in re.split(r"<br\s*/?>", desc):
        line = html.unescape(re.sub(r"<[^>]+>", "", line)).strip()
        if not line:
            continue
        if re.fullmatch(r"https?://\S+", line):
            links.append({"label": prev, "url": line})
            continue
        for url in re.findall(r"https?://\S+?(?=\.?(?:\s|$))", line):
            host = urlparse(url).netloc
            url = {"tinyurl.com": SHEET_URL, "www.youtube.com": video_url}.get(host, url)
            links.append({"label": INLINE_LINKS[host], "url": url})
        intro.append(re.sub(r"(?:,? found here)?:? (?:at )?https?://\S+?(\.?)(?=\s|$)", r"\1", line).strip())
        prev = line
    return intro, links


def read_xlsx():
    z = zipfile.ZipFile(ROOT / "source/companion-sheet.xlsx")
    strings = ["".join(t.text or "" for t in si.iter(X + "t"))
               for si in ET.fromstring(z.read("xl/sharedStrings.xml"))]
    sheet = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
    rels = {r.get("Id"): r.get("Target")
            for r in ET.fromstring(z.read("xl/worksheets/_rels/sheet1.xml.rels"))}
    rows = {}
    for row in sheet.iter(X + "row"):
        cells = {}
        for c in row.findall(X + "c"):
            v = c.findtext(X + "v")
            if v is None and c.find(X + "is") is not None:
                v = "".join(t.text or "" for t in c.find(X + "is").iter(X + "t"))
            elif v is not None and c.get("t") == "s":
                v = strings[int(v)]
            if v not in (None, ""):
                cells[col_index(re.match(r"[A-Z]+", c.get("r")).group())] = v
        rows[int(row.get("r"))] = cells
    links = {}
    for h in sheet.iter(X + "hyperlink"):
        m = re.fullmatch(r"([A-Z]+)(\d+)", h.get("ref"))
        links[(int(m[2]), col_index(m[1]))] = rels[h.get(R + "id")]
    # Sections: a title row (A only) followed by a header row starting "Name".
    sections = {}
    for r in sorted(rows):
        if list(rows[r]) == [0] and rows.get(r + 1, {}).get(0) == "Name":
            header = rows[r + 1]
            data, n = [], r + 2
            while rows.get(n, {}).get(0):
                data.append(n)
                n += 1
            sections[rows[r][0]] = {"header": {i: h.strip() for i, h in header.items()},
                                    "last": max(header), "rows": data}
    return rows, links, sections


class SheetHTML(HTMLParser):
    """rows[row][col] = {"text": str, "links": [(text, href)]} from the Sheets web-page export."""

    def __init__(self, path):
        super().__init__()
        self.rows, self.row, self.link = {}, None, None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "th" and re.fullmatch(r"0R\d+", attrs.get("id") or ""):
            self.row = self.rows.setdefault(int(attrs["id"][2:]) + 1, [])
        elif tag == "td" and self.row is not None:
            self.row.append({"text": "", "links": []})
        elif tag == "a" and self.row:
            self.link = ["", attrs.get("href", "")]

    def handle_endtag(self, tag):
        if tag == "a" and self.link:
            self.row[-1]["links"].append(tuple(self.link))
            self.link = None
        elif tag == "tr":
            self.row = None

    def handle_data(self, data):
        if self.row:
            self.row[-1]["text"] += data
            if self.link:
                self.link[0] += data


def main():
    desc, folders = read_kml()
    video_id = re.search(r"youtube\.com/live/([\w-]{11})", desc)[1]
    video_url = f"https://www.youtube.com/watch?v={video_id}"
    intro, links = read_intro(desc, video_url)
    rows, xlsx_links, sections = read_xlsx()
    page = SheetHTML(ROOT / "source/companion-sheet.html").rows
    geo_path = ROOT / "data/geocode.json"
    geo = json.loads(geo_path.read_text(encoding="utf-8")) if geo_path.exists() else {}

    problems, notes = [], []
    categories, entries, used_rows = [], [], Counter()
    for cat_name, marks in folders:
        cat_id = slug(cat_name)
        categories.append({"id": cat_id, "name": cat_name, "count": len(marks)})
        sec = sections[cat_name]
        by_name = {}
        for r in sec["rows"]:
            by_name.setdefault(match_key(rows[r][0]), []).append(r)
        src_col = next(i for i, h in sec["header"].items() if h == "Sources")
        for pm in marks:
            name = tidy_name(pm["name"])
            if name != pm["name"].strip():
                notes.append(f"name tidied: {pm['name']!r} -> {name!r}")
            hits = by_name.get(match_key(pm["name"]), [])
            if len(hits) != 1:
                problems.append(f"{name}: {len(hits)} sheet rows match")
                continue
            r = hits[0]
            used_rows[r] += 1
            cells = page.get(r, [])
            if not cells or cells[0]["text"].strip() != rows[r][0].strip():
                problems.append(f"{name}: HTML export row {r} does not line up with the xlsx")
                continue

            # Every xlsx link should also be one of the HTML export's links for that cell.
            for (lr, lc), target in xlsx_links.items():
                if lr == r and unwrap(target) not in [unwrap(h) for _, h in cells[lc]["links"]]:
                    notes.append(f"row {r}: xlsx link {target} not in HTML export cell")

            # Timestamps: stamps in the KML text, checked against the sheet's YouTube links.
            sheet_stamps = {}
            for c, cell in enumerate(cells):
                for text, href in cell["links"]:
                    if c != src_col and "youtube.com" in href:
                        t = parse_qs(urlparse(href).query)["t"][0].rstrip("s")
                        sheet_stamps[text.strip(" ()")] = int(t)
            timestamps = []
            for f in pm["fields"]:
                for label in STAMP.findall(f["value"]):
                    secs = stamp_seconds(label)
                    linked = sheet_stamps.pop(label, None)
                    if linked is None:
                        notes.append(f"{name}: no sheet link for ({label}), seconds taken from text")
                    elif linked != secs and (name, label) in TIMESTAMP_OVERRIDES:
                        notes.append(f"{name}: ({label}) is {secs}s but sheet link says t={linked}; "
                                     f"using {TIMESTAMP_OVERRIDES[name, label]} (override)")
                        secs = TIMESTAMP_OVERRIDES[name, label]
                        fixed = f"{secs // 3600}:{secs // 60 % 60:02}:{secs % 60:02}"
                        f["value"] = f["value"].replace(f"({label}", f"({fixed}")
                        label = fixed
                    elif linked != secs:
                        problems.append(f"{name}: ({label}) is {secs}s but sheet link says t={linked}")
                    timestamps.append({"label": label, "seconds": secs,
                                       "url": f"{video_url}&t={secs}s"})
            for label in sheet_stamps:
                problems.append(f"{name}: sheet timestamp link {label!r} has no matching stamp in the KML text")

            src_cell = cells[src_col]
            urls = [unwrap(h) for _, h in src_cell["links"]]
            sources = [{"label": str(i), "url": u}
                       for i, u in enumerate((u for u in urls if re.match(r"https?://", u)), 1)]
            refs = re.findall(r"\d+", src_cell["text"])
            if len(refs) != len(urls):
                notes.append(f"{name}: Sources cell reads {src_cell['text'].strip()!r} but has {len(urls)} links")

            g = geo.get(pm["address"]) or {}
            last = chr(65 + sec["last"])
            entries.append({
                "id": slug(name),
                "name": name,
                "category": cat_id,
                "color": pm["color"],
                "address": pm["address"],
                "lat": g.get("lat"), "lng": g.get("lng"), "precision": g.get("precision"),
                "fields": pm["fields"],
                "timestamps": timestamps,
                "sources": sources,
                "sheetRow": r,
                "sheetUrl": f"{SHEET_URL}#gid={GID}&range=A{r}:{last}{r}",
            })

    # Self-check.
    all_rows = [r for s in sections.values() for r in s["rows"]]
    problems += [f"sheet row {r} unmatched" for r in all_rows if not used_rows[r]]
    problems += [f"sheet row {r} matched {n} times" for r, n in used_rows.items() if n > 1]
    if len(entries) != 55:
        problems.append(f"{len(entries)} entries, expected 55")
    problems += [f"duplicate id {i}" for i, n in Counter(e["id"] for e in entries).items() if n > 1]
    for e in entries:
        values = [f["value"] for f in e["fields"]]
        for t in e["timestamps"]:
            if not any(f"({t['label']}" in v for v in values):
                problems.append(f"{e['name']}: timestamp {t['label']} not in field text")
    for url in [l["url"] for l in links] + [u["url"] for e in entries for u in e["timestamps"] + e["sources"]]:
        if not re.match(r"https?://", url):
            problems.append(f"non-http URL {url}")

    print("categories:", ", ".join(f"{c['name']} {c['count']}" for c in categories))
    print("entries:", len(entries), "| timestamps:", sum(len(e["timestamps"]) for e in entries),
          "| sources:", sum(len(e["sources"]) for e in entries))
    for label, test in [("0 timestamps", lambda e: not e["timestamps"]),
                        ("0 sources", lambda e: not e["sources"]),
                        ("no coordinates", lambda e: e["lat"] is None)]:
        hit = [e["name"] for e in entries if test(e)]
        print(f"{label} ({len(hit)}):", "; ".join(hit) or "-")
    for n in notes:
        print("note:", n)
    if problems:
        raise SystemExit("FAILED:\n  " + "\n  ".join(problems))

    out = {
        "title": "Rededicate 250 Directory",
        "intro": intro,
        "links": links,
        "video": {"id": video_id, "url": video_url},
        "sheet": {"url": SHEET_URL},
        "categories": categories,
        "entries": entries,
    }
    (ROOT / "data/directory.json").write_text(
        json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print("wrote data/directory.json")


if __name__ == "__main__":
    main()
