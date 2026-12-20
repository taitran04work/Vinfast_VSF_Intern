"""GET /locations cho bản đồ (F-23)."""

import datetime as dt

from app.catalog import load_catalog
from app.models import Booking, Location, catalog_id
from app.seed import seed_catalog


def test_repo_has_all_location_types():
    cat = load_catalog()
    assert len({loc.type for loc in cat.locations}) == 10
    # Trạm sạc thật từ OpenStreetMap (scripts/import-osm-locations.py), tỉnh nào cũng có trạm sạc ô tô
    osm = [loc for loc in cat.locations if loc.slug.startswith("osm-")]
    assert len(osm) >= 300
    assert {p.code for p in cat.provinces} == {
        loc.province_code for loc in cat.locations if loc.type == "charging_car"
    }


def test_seed_removes_dropped_locations_unless_referenced(session):
    cat = load_catalog()
    dropped, referenced = cat.locations[-1], cat.locations[-2]
    booking = Booking(
        kind="service",
        model_id=catalog_id("model", "vf-8"),
        full_name="Khách",
        phone="0912345678",
        date=dt.date(2030, 1, 1),
        timeslot="08:00-09:00",
        province_code=referenced.province_code,
        location_id=catalog_id("location", referenced.slug),
    )
    session.add(booking)
    session.flush()
    try:
        seed_catalog(session, cat.model_copy(update={"locations": cat.locations[:-2]}), reset=True)
        assert session.get(Location, catalog_id("location", dropped.slug)) is None
        assert session.get(Location, catalog_id("location", referenced.slug)) is not None
    finally:
        session.rollback()


def test_filter_by_province_and_type(client, requires_db):
    res = client.get("/api/v1/locations", params={"province": "ha-noi", "type": "charging_car"})
    assert res.status_code == 200
    assert res.headers["cache-control"] == "public, max-age=3600"
    items = res.json()
    assert len(items) >= 5
    assert {i["provinceCode"] for i in items} == {"ha-noi"}
    assert {i["type"] for i in items} == {"charging_car"}
    assert {"slug", "name", "address", "lat", "lng", "openHours"} <= set(items[0])


def test_multiple_types_repeat_or_comma(client, requires_db):
    a = client.get("/api/v1/locations?province=ha-noi&type=showroom_car&type=battery_swap").json()
    b = client.get("/api/v1/locations?province=ha-noi&type=showroom_car,battery_swap").json()
    assert a == b
    assert {i["type"] for i in a} == {"showroom_car", "battery_swap"}


def test_search_and_bbox(client, requires_db):
    found = client.get("/api/v1/locations", params={"q": "đổi pin"}).json()
    assert found and all(i["type"] == "battery_swap" for i in found)
    # Khung bao quanh Hà Nội: không có điểm của TP. Hồ Chí Minh
    box = client.get("/api/v1/locations", params={"bbox": "105.6,20.8,106.1,21.3"}).json()
    assert box and "ho-chi-minh" not in {i["provinceCode"] for i in box}


def test_invalid_filters(client, requires_db):
    res = client.get("/api/v1/locations", params={"type": "spaceport"})
    assert res.status_code == 400
    assert res.json()["error"]["fields"] == {"type": "invalidChoice"}
    res = client.get("/api/v1/locations", params={"bbox": "1,2,3"})
    assert res.json()["error"]["fields"] == {"bbox": "bboxInvalid"}
