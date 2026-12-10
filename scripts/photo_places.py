"""Read downloaded originals locally. Emit only approximate, unreviewed city/year counts."""
from collections import Counter, defaultdict
from pathlib import Path
import argparse
import hashlib
import json
import math
import re
import zipfile

from PIL import Image
try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass  # Unsupported HEIC originals count as unreadable.

def is_placeholder(attributes):
    # FILE_ATTRIBUTE_OFFLINE, RECALL_ON_OPEN or RECALL_ON_DATA_ACCESS.
    return bool(attributes & (0x1000 | 0x40000 | 0x400000))

def coordinates(gps):
    def axis(parts, direction, allowed):
        if isinstance(direction, bytes):
            direction = direction.decode("ascii")
        if direction not in allowed or len(parts) != 3:
            raise ValueError("Invalid axis")
        d, m, s = map(float, parts)
        if not (0 <= d and 0 <= m < 60 and 0 <= s < 60):
            raise ValueError("Invalid degrees")
        return (d + m/60 + s/3600) * (-1 if direction in ("S", "W") else 1)
    try:
        lat = axis(gps[2], gps[1], ("N", "S"))
        lon = axis(gps[4], gps[3], ("E", "W"))
        if abs(lat) <= 90 and abs(lon) <= 180 and (lat or lon):
            return lat, lon
    except (KeyError, IndexError, ValueError, TypeError, ZeroDivisionError, OverflowError):
        pass
    return None

class CityIndex:
    """Resolve a nearby travel hub locally, with an optional smaller-town fallback."""
    def __init__(self, file, towns=None):
        self.cells = defaultdict(list)
        self.towns = CityIndex(towns) if towns else None
        with zipfile.ZipFile(file) as archive:
            [source] = [name for name in archive.namelist() if re.fullmatch(r"cities\d+\.txt", name)]
            with archive.open(source) as stream:
                self._load(stream)

    def _load(self, stream):
        for line in stream:
            row = line.decode("utf-8").rstrip("\r\n").split("\t")
            lat, lon = float(row[4]), float(row[5])
            self.cells[math.floor(lat), math.floor(lon)].append((lat, lon, row[1], row[10], row[8]))

    def lookup(self, lat, lon):
        best, result = 40.0, None
        radius = min(180, math.ceil(.37 / max(.001, math.cos(math.radians(abs(lat) + .37)))))
        for i in range(math.floor(lat) - 1, math.floor(lat) + 2):
            for j in range(math.floor(lon) - radius, math.floor(lon) + radius + 1):
                for a, b, *city in self.cells.get((i, (j + 180) % 360 - 180), []):
                    radians = math.radians
                    hav = math.sin(radians(a-lat)/2)**2 + math.cos(radians(lat))*math.cos(radians(a))*math.sin(radians(b-lon)/2)**2
                    km = 12742 * math.asin(math.sqrt(min(1, hav)))
                    if km < best:
                        best, result = km, tuple(city)
        if not result and self.towns:
            return self.towns.lookup(lat, lon)
        return result

def sources(root, stats):
    try:
        for file in root.iterdir():
            try:
                if file.is_symlink() or is_placeholder(getattr(file.stat(), "st_file_attributes", 0)):
                    stats["skipped_cloud_or_link"] += 1
                elif file.is_dir():
                    if not file.is_junction():
                        yield from sources(file, stats)
                elif file.suffix.lower() in {".heic", ".heif", ".jpg", ".jpeg", ".tif", ".tiff", ".png", ".webp"}:
                    yield file
                else:
                    stats["other_files"] += 1
            except OSError:
                stats["inaccessible"] += 1
    except OSError:
        stats["inaccessible"] += 1

def scan(root, cities):
    counts, stats, seen = Counter(), Counter(), set()
    for file in sources(root, stats):
        stats["examined"] += 1
        try:
            with Image.open(file) as image:
                exif = image.getexif()
                point = coordinates(exif.get_ifd(34853))
                if not point:
                    stats["missing_gps"] += 1
                    continue
                date = exif.get_ifd(34665).get(36867) or exif.get(306, "")
                year = str(date)[:4] if re.match(r"^(19|20)\d\d:", str(date)) else "unknown"
            # Hashes are used only in memory, never in the report.
            with file.open("rb") as stream:
                digest = hashlib.file_digest(stream, "sha256").digest()
            if digest in seen:
                stats["duplicate"] += 1
                continue
            seen.add(digest)
            stats["geotagged"] += 1
            city = cities.lookup(*point)
            if city is None:
                stats["no_city_nearby"] += 1
                continue
            counts[(*city, year)] += 1
        except (OSError, ValueError, TypeError, KeyError, IndexError, SyntaxError, OverflowError, Image.DecompressionBombError):
            stats["unreadable"] += 1
    return {"summary": dict(stats), "candidates": [
        dict(city=city, region=region, country=country, year=year, count=n)
        for (city, region, country, year), n in sorted(counts.items())
    ], "source": "Approximate cities from GeoNames · geonames.org · CC BY 4.0. Review before adding."}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("originals", type=Path)
    parser.add_argument("--cities", type=Path, required=True)
    parser.add_argument("--towns", type=Path, help="Optional local GeoNames cities500.zip for remote areas")
    args = parser.parse_args()
    if not args.originals.is_dir() or not args.cities.is_file():
        parser.error("Supply a downloaded photo directory and a local GeoNames cities15000.zip file.")
    output = Path.home() / ".portfolio-private" / "city-candidates.json"
    output.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    result = scan(args.originals, CityIndex(args.cities, args.towns))
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(result["summary"])
    print("Review the city and year candidates in ~/.portfolio-private/city-candidates.json")
