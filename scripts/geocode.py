import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KML = os.path.join(ROOT, "source", "directory.kml")
OUT = os.path.join(ROOT, "data", "geocode.json")
UA = "rededicate250-map-geocoder/1.0"
# query to use instead of the KML address, and the precision that query gives
OVERRIDES = {
    "Atlanta, GA (residence)": ("Atlanta, GA", "city"),
    "Dallas, TX (residence)": ("Dallas, TX", "city"),
    "Franklin, TN (residence)": ("Franklin, TN", "city"),
    "1400 Defense Pentagon, Washington, DC 20301": ("The Pentagon, Arlington, VA 22202", "address"),
    "104 Hart Senate Office Building, Washington, DC 20510": ("Hart Senate Office Building, Washington, DC 20510", "address"),
    "50 F St NW Ste 530, Washington, DC 20001": ("50 F St NW, Washington, DC 20001", "street"),
}
STATE_RE = re.compile(r",\s*[A-Z]{2}(?:\s+\d{5}(?:-\d{4})?)?$")


def addresses():
    with open(KML, encoding="utf-8") as f:
        raw = re.findall(r"<address>(.*?)</address>", f.read(), re.S)
    keys = []
    for t in raw:
        t = t.strip()
        if t.startswith("<![CDATA[") and t.endswith("]]>"):
            t = t[len("<![CDATA["):-len("]]>")]
        keys.append(html.unescape(t).strip())
    return list(dict.fromkeys(keys))


def ladder(key):
    street = bool(re.search(r"\d", key.split(",")[0]))
    out = []
    if key in OVERRIDES:
        out.append(OVERRIDES[key])
    out.append((key, "address" if street else "city"))
    norm = re.sub(r"\s*\([^)]*\)", "", key)
    norm = re.sub(r",\s*(\d{5}(?:-\d{4})?)$", r" \1", norm)
    norm = re.sub(r"#\s*\w+", "", norm)
    norm = re.sub(r"\b(?:Suite|Ste|Room|Rm|Unit|Apt|Floor)\b\.?\s*\w+", "", norm, flags=re.I)
    norm = re.sub(r"\b\d+(?:st|nd|rd|th)\s+floor\b", "", norm, flags=re.I)
    parts = [p.strip() for p in norm.split(",") if p.strip()]
    if len(parts) > 2 and re.match(r"\d", parts[0]) and re.match(r"\d", parts[1]):
        parts = parts[1:]
    out.append((", ".join(parts), "street" if street else "city"))
    if len(parts) >= 3:
        state = re.sub(r"\s+\d{5}(?:-\d{4})?$", "", parts[-1])
        out.append((f"{parts[-2]}, {parts[-1]}", "city"))
        out.append((f"{parts[-2]}, {state}", "city"))
    seen, res = set(), []
    for q, p in out:
        if q not in seen:
            seen.add(q)
            res.append((q, p))
    return res


def search(q):
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(
        {"format": "jsonv2", "limit": 1, "addressdetails": 0, "q": q})
    for _ in range(2):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=20) as r:
                res = json.load(r)
            time.sleep(1.2)
            return res
        except Exception as e:
            print(f"    request error for {q!r}: {e}", file=sys.stderr)
            time.sleep(5)
    return None


def save(cache):
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(cache, f, indent=1, ensure_ascii=False, sort_keys=True)
        f.write("\n")


def main():
    keys = addresses()
    cache = {}
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            cache = json.load(f)
    for key in keys:
        if key in cache and cache[key]["query"] == OVERRIDES.get(key, (cache[key]["query"],))[0]:
            continue
        print(key)
        for q, prec in ladder(key):
            hits = search(q)
            if hits:
                cache[key] = {"lat": round(float(hits[0]["lat"]), 5),
                              "lng": round(float(hits[0]["lon"]), 5),
                              "precision": prec, "query": q}
                save(cache)
                print(f"  {prec}: {q}")
                break
        else:
            print("  FAILED")

    for key in keys:
        if key in cache and STATE_RE.search(re.sub(r"\s*\([^)]*\)\s*$", "", key)):
            e = cache[key]
            if not (17 <= e["lat"] <= 72 and -180 <= e["lng"] <= -64):
                print(f"VIOLATION {key!r}: lat={e['lat']} lng={e['lng']}")
                del cache[key]
    save(cache)

    counts = {"address": 0, "street": 0, "city": 0}
    failed = []
    for k in keys:
        if k in cache:
            counts[cache[k]["precision"]] += 1
        else:
            failed.append(k)
    print(f"total unique addresses: {len(keys)}")
    for p in ("address", "street", "city"):
        print(f"  {p}: {counts[p]}")
    print("failed:")
    for k in failed:
        print(f"  {k}")


if __name__ == "__main__":
    main()
