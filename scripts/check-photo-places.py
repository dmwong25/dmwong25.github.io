"""Offline fixtures for the private travel photo indexer."""
import plistlib
import sqlite3
import tempfile
import zipfile
from pathlib import Path
from PIL import Image
from photo_places import coordinates, is_placeholder, scan, CityIndex
from icloud_places import point_from_record, summarize, review_page

assert coordinates({1: "S", 2: (25, 30, 0), 3: "W", 4: (54, 15, 0)}) == (-25.5, -54.25)
assert coordinates({}) is None
assert coordinates({1: "N", 2: (100, 1, 0), 3: "E", 4: (10, 2, 0)}) is None
assert is_placeholder(0x400000) and is_placeholder(0x1000) and not is_placeholder(32)
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    with zipfile.ZipFile(root / "cities.zip", "w") as archive:
        archive.writestr("cities15000.txt", "1\tSeoul\tSeoul\t\t37.55\t126.98\tP\tPPLC\tKR\t\t11\n")
    index = CityIndex(root / "cities.zip")
    assert index.lookup(37.552, 126.98) == ("Seoul", "11", "KR")
    assert index.lookup(0, 0) is None
    with zipfile.ZipFile(root / "towns.zip", "w") as archive:
        archive.writestr("cities500.txt", "2\tVillage\tVillage\t\t41.20\t-179.98\tP\tPPL\tAA\t\t01\n")
    expanded = CityIndex(root / "cities.zip", root / "towns.zip")
    assert expanded.lookup(41.20, 179.99) == ("Village", "01", "AA")
    assert expanded.lookup(37.552, 126.98) == ("Seoul", "11", "KR")
    photo = Image.new("RGB", (3, 3))
    exif = Image.Exif()
    exif[34853] = {1: "N", 2: (37, 33, 0), 3: "E", 4: (126, 58, 0)}
    exif[306] = "2023:11:24 12:00:00"
    photo.save(root / "private.jpg", exif=exif)
    (root / "copy.jpg").write_bytes((root / "private.jpg").read_bytes())
    photo.save(root / "blank.jpg")
    (root / "invalid.heic").write_bytes(b"invalid")
    result = scan(root, index)
    assert result["summary"]["geotagged"] == 1 and result["summary"]["duplicate"] == 1
    assert result["summary"]["missing_gps"] == 1 and result["summary"]["unreadable"] == 1
    assert result["candidates"] == [{"city":"Seoul", "region":"11", "country":"KR", "year":"2023", "count":1}]
    assert all(x not in str(result) for x in ["private.jpg", "37.55", "126.98", "11:24", tmp])
    catalog = root / "catalog.db"
    db = sqlite3.connect(catalog)
    db.execute("CREATE TABLE server_items(year, master_rec, isHidden, is_deleted, is_expunged, is_shared, is_deleted_locally)")
    record = b"prefix" + plistlib.dumps({"{GPS}": {"Latitude": 37.55, "Longitude": 126.98,
        "LatitudeRef": "N", "LongitudeRef": "E"}}, fmt=plistlib.FMT_BINARY)
    assert point_from_record(record) == (37.55, 126.98)
    assert point_from_record(b"bad bplist00") is None
    for flag in range(-1, 5):
        db.execute("INSERT INTO server_items VALUES(?,?,?,?,?,?,?)",
                   [2023, record] + [int(i == flag) for i in range(5)])
    db.commit()
    db.close()
    before = catalog.read_bytes()
    report = summarize(catalog, index)
    assert report["summary"] == {"indexed": 1, "geotagged": 1}
    assert report["candidates"] == result["candidates"]
    assert catalog.read_bytes() == before
    assert all(x not in str(report) for x in ["37.55", "126.98", "private.jpg", tmp])
    report["candidates"][0].update({"gps": "exact point", "city": "</script>Seoul"})
    page = review_page(report)
    assert "exact point" not in page and "</script>Seoul" not in page
    assert "\\u003c/script>Seoul" in page and "connect-src 'none'" in page
    assert "src=" not in page and "fetch(" not in page
print("Verified GPS conversion, private city summaries, duplicate handling and missing or unreadable photos.")
