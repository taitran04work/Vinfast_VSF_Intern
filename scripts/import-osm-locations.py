"""Nhập trạm sạc, showroom và xưởng VinFast / V-GREEN từ OpenStreetMap vào data/catalog/locations.json (T-28).

Chạy:  python scripts/import-osm-locations.py [--cache DIR]

- Tải qua Overpass API: mọi trạm sạc, cửa hàng ô tô / xe máy, xưởng ô tô ở Việt Nam rồi lọc tên, thương
  hiệu, đơn vị vận hành có "VinFast" hoặc "V-GREEN". Tỉnh của từng điểm lấy theo ranh giới 34 tỉnh của OSM
  (mỗi tỉnh một truy vấn, nghỉ giữa các lần để không dồn tải lên máy chủ công cộng).
- Kết quả tải được lưu trong thư mục cache (mặc định .osm-cache/, đã gitignore): chạy lại thì dùng lại.
- Gộp vào catalog: điểm OSM có slug `osm-<node|way|relation>-<id>`, thay toàn bộ trạm sạc minh hoạ.
  Showroom, xưởng minh hoạ có từ trước được giữ (đặt cọc, đặt lịch cần mỗi tỉnh có ít nhất một điểm, đơn
  cũ còn tham chiếu); showroom minh hoạ sinh thêm ở T-28 bị bỏ. Loại OSM không có thì giữ dữ liệu minh hoạ.

Dữ liệu OSM theo giấy phép ODbL: hiển thị phải ghi "© OpenStreetMap contributors".
"""

import argparse
import json
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "data" / "catalog"
OVERPASS = "https://overpass-api.de/api/interpreter"
AGENT = "vinfast-web-clone-intern/0.1 (demo)"
BRAND = re.compile(r"v-?green|vinfast", re.I)

ALL_QUERY = """[out:json][timeout:300];
area["ISO3166-1"="VN"][admin_level=2]->.vn;
(
  nwr["amenity"="charging_station"](area.vn);
  nwr["shop"="car"](area.vn);
  nwr["shop"="car_repair"](area.vn);
  nwr["shop"~"^(motorcycle|scooter)$"](area.vn);
);
out center tags;"""

PROVINCES_QUERY = """[out:json][timeout:120];
area["ISO3166-1"="VN"][admin_level=2]->.vn;
rel(area.vn)["boundary"="administrative"]["admin_level"="4"];
out tags;"""

IDS_IN_PROVINCE = """[out:json][timeout:90];
area({area})->.p;
(nwr["amenity"="charging_station"](area.p);nwr["shop"~"^(car|car_repair|motorcycle|scooter)$"](area.p););
out ids;"""

# Showroom ô tô minh hoạ sinh thêm ở T-28 (không có đơn nào tham chiếu): bỏ khi đã có dữ liệu thật
GENERATED_DEMO = re.compile(
    r"^(vinfast|showroom-xe-may-dien-vinfast)-[a-z-]+-\d+$|^showroom-xe-may-dien-vinfast-(?!ha-noi$|hai-phong$|da-nang$|ho-chi-minh$)"
)


def overpass(query: str, timeout: int = 330) -> dict:
    data = urllib.parse.urlencode({"data": query}).encode()
    req = urllib.request.Request(OVERPASS, data=data, headers={"User-Agent": AGENT})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as res:  # noqa: S310 (URL cố định https)
                return json.load(res)
        except Exception as ex:  # 429/502/504 khi máy chủ bận: chờ rồi thử lại
            print(f"  Overpass lỗi ({ex}), thử lại...", file=sys.stderr)
            time.sleep(15 * (attempt + 1))
    raise SystemExit("Overpass không trả lời, thử lại sau")


def cached(path: Path, fetch) -> dict:
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    data = fetch()
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def slugify(s: str) -> str:
    s = unicodedata.normalize("NFD", s).replace("đ", "d").replace("Đ", "D")
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def province_code(osm_name: str, codes: set[str]) -> str:
    code = slugify(re.sub(r"^(Thành phố|Tỉnh)\s+", "", osm_name))
    if code not in codes:
        raise SystemExit(f"Không khớp tỉnh OSM '{osm_name}' với provinces.json")
    return code


def classify(tags: dict) -> str | None:
    if not any(BRAND.search(tags.get(k, "")) for k in ("name", "brand", "operator", "network")):
        return None
    shop = tags.get("shop")
    if tags.get("amenity") == "charging_station":
        scooter = "xe máy" in tags.get("name", "").lower() or (
            tags.get("motorcycle") == "yes" and tags.get("motorcar") != "yes"
        )
        return "charging_scooter" if scooter else "charging_car"
    if shop == "car":
        return "showroom_car"
    if shop in ("motorcycle", "scooter"):
        return "showroom_scooter"
    if shop == "car_repair":
        return "service_car"
    return None


DEFAULT_NAME = {
    "charging_car": "Trạm sạc V-GREEN",
    "charging_scooter": "Trạm sạc xe máy V-GREEN",
    "showroom_car": "Showroom VinFast",
    "showroom_scooter": "Cửa hàng xe máy điện VinFast",
    "service_car": "Xưởng dịch vụ VinFast",
}
GENERIC = re.compile(r"^(trạm sạc( điện)? )?(vinfast|v-?green)( \(xe máy điện\))?$", re.I)


def address(tags: dict, province: str) -> str:
    if tags.get("addr:full"):
        return tags["addr:full"]
    street = " ".join(x for x in (tags.get("addr:housenumber"), tags.get("addr:street")) if x)
    parts = [street, tags.get("addr:subdistrict") or tags.get("addr:suburb"), province]
    return ", ".join(p for p in parts if p)


def main() -> None:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")  # console Windows mặc định cp1252
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", default=str(ROOT / ".osm-cache"))
    args = ap.parse_args()
    cache = Path(args.cache)
    cache.mkdir(exist_ok=True)

    provinces = json.loads((CATALOG / "provinces.json").read_text(encoding="utf-8"))["items"]
    names = {p["code"]: p["name"] for p in provinces}

    elements = cached(cache / "all.json", lambda: overpass(ALL_QUERY))["elements"]
    osm_provinces = cached(cache / "provinces.json", lambda: overpass(PROVINCES_QUERY))["elements"]

    ids_path = cache / "ids-by-province.json"
    by_province: dict[str, list[str]] = (
        json.loads(ids_path.read_text(encoding="utf-8")) if ids_path.exists() else {}
    )
    for p in osm_provinces:
        name = p["tags"]["name"]
        if name in by_province:
            continue
        print(f"Lấy danh sách điểm ở {name}...", file=sys.stderr)
        res = overpass(IDS_IN_PROVINCE.format(area=3600000000 + p["id"]), timeout=150)
        by_province[name] = [f"{e['type']}/{e['id']}" for e in res["elements"]]
        ids_path.write_text(json.dumps(by_province, ensure_ascii=False), encoding="utf-8")
        time.sleep(2)

    codes = set(names)
    where = {ref: province_code(name, codes) for name, refs in by_province.items() for ref in refs}

    imported = []
    counters: dict[tuple[str, str], int] = {}
    for e in sorted(elements, key=lambda x: (x["type"], x["id"])):
        tags = e.get("tags", {})
        kind = classify(tags)
        ref = f"{e['type']}/{e['id']}"
        if not kind or ref not in where:
            continue
        code = where[ref]
        point = e.get("center") or {"lat": e.get("lat"), "lon": e.get("lon")}
        name = tags.get("name", "").strip()
        if not name or GENERIC.match(name):
            key = (code, kind)
            counters[key] = counters.get(key, 0) + 1
            name = f"{DEFAULT_NAME[kind]} {names[code]} #{counters[key]}"
        imported.append(
            {
                "slug": f"osm-{e['type']}-{e['id']}",
                "type": kind,
                "name": name,
                "address": address(tags, names[code]),
                "provinceCode": code,
                "lat": round(point["lat"], 6),
                "lng": round(point["lon"], 6),
                "phone": tags.get("phone") or tags.get("contact:phone"),
                "openHours": tags.get("opening_hours"),
            }
        )

    path = CATALOG / "locations.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    # Trạm sạc: tỉnh nào OSM đã có loại đó thì bỏ hết điểm minh hoạ; tỉnh chưa có thì giữ một trạm minh
    # hoạ gốc (slug không có số đuôi) để bản đồ không trống cả tỉnh
    has_osm = {(x["provinceCode"], x["type"]) for x in imported}

    def keep(x: dict) -> bool:
        if x["slug"].startswith("osm-"):
            return False
        if x["type"] in ("charging_car", "charging_scooter"):
            return (x["provinceCode"], x["type"]) not in has_osm and not re.search(r"-\d+$", x["slug"])
        return not (x["type"] in ("showroom_car", "showroom_scooter") and GENERATED_DEMO.match(x["slug"]))

    kept = [x for x in data["items"] if keep(x)]
    data["$comment"] = (
        "Các điểm slug osm-*: © OpenStreetMap contributors (ODbL), nhập bằng "
        "scripts/import-osm-locations.py. Các điểm còn lại là dữ liệu minh hoạ (SPEC F-23): toạ độ tạo "
        "quanh trung tâm tỉnh, địa chỉ chung chung; trạm sạc minh hoạ chỉ còn ở tỉnh OSM chưa có trạm."
    )
    data["items"] = kept + imported
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="")

    by_type: dict[str, int] = {}
    for x in imported:
        by_type[x["type"]] = by_type.get(x["type"], 0) + 1
    print(f"OSM: {len(imported)} điểm {by_type}; giữ {len(kept)} điểm minh hoạ; tổng {len(data['items'])}")


if __name__ == "__main__":
    main()
