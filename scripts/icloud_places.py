"""Read only the local iCloud for Windows photo index. No account access or downloads.

Apple can change this schema. Fail closed if required privacy flags are absent.
Both outputs contain only private city/year summaries outside the website.
"""
from collections import Counter
import argparse
import os
from pathlib import Path
import plistlib
import sqlite3
import json
from photo_places import CityIndex

VISIBLE = " AND ".join("NOT " + column for column in
                       ("isHidden", "is_deleted", "is_expunged", "is_shared", "is_deleted_locally"))

def point_from_record(record):
    if not isinstance(record, bytes):
        return None
    pos = record.rfind(b"bplist00")
    if pos < 0:
        return None
    # Read only the photo's ImageIO metadata property list.
    try:
        metadata = plistlib.loads(record[pos:])
        gps = metadata.get("{GPS}", {})
        a, b = gps.get("LatitudeRef"), gps.get("LongitudeRef")
        if a not in ("N","S") or b not in ("E","W"):
            return None
        lat, lon = abs(float(gps["Latitude"])), abs(float(gps["Longitude"]))
        if not (0 <= lat <= 90 and 0 <= lon <= 180 and (lat or lon)):
            return None
        return (-lat if a == "S" else lat, -lon if b == "W" else lon)
    except (plistlib.InvalidFileException, TypeError, AttributeError, KeyError, ValueError, OverflowError):
        return None

def summarize(database, cities):
    conn = sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True, timeout=3)
    try:
        conn.execute("PRAGMA query_only=ON")
        conn.execute("BEGIN")
        total = conn.execute("SELECT count(*) FROM server_items WHERE " + VISIBLE).fetchone()[0]
        counts, stats, cache = Counter(), Counter(), {}
        stats["indexed"] = total
        years = dict(conn.execute("SELECT year,count(*) FROM server_items WHERE " + VISIBLE + " GROUP BY year"))
        # Avoid inspecting unrelated fields or the assets themselves. No original GPS is saved.
        rows = conn.execute("SELECT year,master_rec FROM server_items WHERE " + VISIBLE +
                            " AND instr(master_rec, ?) > 0", (b"Latitude",))
        for year, record in rows:
            point = point_from_record(record)
            if not point:
                stats["unsupported_metadata"] += 1
                continue
            stats["geotagged"] += 1
            cell = tuple(round(n, 2) for n in point)
            if cell not in cache:
                cache[cell] = cities.lookup(*cell)
            city = cache[cell]
            if not city:
                stats["no_city_nearby"] += 1
                continue
            counts[(*city, str(year or "unknown"))] += 1
    finally:
        conn.close()
    return {"summary": dict(stats), "years": years, "candidates": [
        dict(city=city, region=region, country=country, year=year, count=n)
        for (city, region, country, year), n in sorted(counts.items())
    ], "source": "Original photo metadata. Approximate cities via GeoNames, CC BY 4.0. Review before use."}

def review_page(report):
    """Embed only the safe review fields, even if a caller passes additional metadata."""
    fields = ("city", "region", "country", "year", "count")
    sanitized = {
        "summary": {key: report["summary"].get(key, 0)
                    for key in ("indexed", "geotagged", "no_city_nearby")},
        "candidates": [{key: row[key] for key in fields} for row in report["candidates"]],
    }
    template = Path(__file__).with_name("places-review.html.txt").read_text(encoding="utf-8-sig")
    encoded = json.dumps(sanitized, ensure_ascii=False).replace("<", "\\u003c")
    return template.replace("__PRIVATE_LOCAL_REPORT__", encoded)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cities", type=Path, required=True)
    parser.add_argument("--towns", type=Path, help="Optional local GeoNames cities500.zip for remote areas")
    args = parser.parse_args()
    cache = Path(os.environ["LOCALAPPDATA"]) / "Packages"
    catalogs = list(cache.glob("AppleInc.iCloud_*/LocalCache/Local/Apple Inc/iCloudPhotoLibrary/client.db"))
    if len(catalogs) != 1 or not args.cities.is_file():
        parser.error("One local iCloud Photos catalog and a GeoNames cities15000.zip file are required.")
    result = summarize(catalogs[0], CityIndex(args.cities, args.towns))
    output = Path.home() / ".portfolio-private" / "icloud-city-candidates.json"
    output.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    output.with_name("atlas-review.html").write_text(review_page(result), encoding="utf-8")
    print(result["summary"], result["years"])
    print("Review city and year matches in ~/.portfolio-private/atlas-review.html")
