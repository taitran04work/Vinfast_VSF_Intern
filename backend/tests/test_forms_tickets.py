"""Form công khai F-04/F-44/F-02 và yêu cầu hỗ trợ F-43 (SPEC §6.8, §6.9)."""

from sqlalchemy import select

from app.config import get_settings
from app.models import Lead, Subscriber, SupportTicket
from tests.conftest import ORIGIN
from tests.test_orders import signup

LEAD = {
    "fullName": "Lê Văn C",
    "phone": "0912 345 678",
    "email": "C@Example.com",
    "modelSlug": "vf-8",
    "provinceCode": "ha-noi",
    "consent": True,
    "source": "/vi/o-to",
}
TICKET = {
    "title": "Xe báo lỗi pin",
    "sector": "car",
    "vehicle": "VF 8",
    "subject": "service",
    "provinceCode": "ha-noi",
    "locationSlug": "xuong-dich-vu-vinfast-ha-noi",
    "detail": "Xe báo lỗi pin khi sạc qua đêm, cần kiểm tra.",
    "fullName": "Lê Văn C",
    "phone": "0912345678",
    "email": "c@example.com",
    "contactChannel": "both",
    "licensePlate": "",
}
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


def test_lead_saved(client, requires_db, session):
    res = client.post("/api/v1/leads", json=LEAD, headers=ORIGIN)
    assert res.status_code == 201, res.text
    lead = session.scalar(select(Lead))
    assert lead is not None
    assert (lead.phone, lead.email, lead.model_slug) == ("0912345678", "c@example.com", "vf-8")
    assert lead.payload == {"kind": "lead", "provinceCode": "ha-noi"}


def test_lead_validation(client, requires_db):
    res = client.post(
        "/api/v1/leads", json={**LEAD, "consent": False, "modelSlug": "xe-la", "phone": "123"}, headers=ORIGIN
    )
    assert res.status_code == 400
    assert res.json()["error"]["fields"] == {"phone": "phoneInvalid"}
    res = client.post("/api/v1/leads", json={**LEAD, "consent": False, "modelSlug": "xe-la"}, headers=ORIGIN)
    assert res.json()["error"]["fields"] == {"consent": "consentRequired", "modelSlug": "invalidChoice"}


def test_honeypot_is_silently_ignored(client, requires_db, session):
    res = client.post("/api/v1/leads", json={**LEAD, "website": "http://spam"}, headers=ORIGIN)
    assert res.status_code == 201
    assert session.scalar(select(Lead)) is None


def test_public_forms_rate_limited(client, requires_db):
    for _ in range(5):
        assert (
            client.post("/api/v1/newsletter", json={"email": "x@example.com"}, headers=ORIGIN).status_code
            == 201
        )
    res = client.post("/api/v1/leads", json=LEAD, headers=ORIGIN)
    assert res.status_code == 429 and "Retry-After" in res.headers


def test_newsletter_upsert(client, requires_db, session):
    for _ in range(2):
        res = client.post(
            "/api/v1/newsletter", json={"email": "N@example.com", "source": "/vi"}, headers=ORIGIN
        )
        assert res.status_code == 201
    assert session.scalar(select(Subscriber).where(Subscriber.email == "n@example.com")) is not None


def test_contact_requires_channel_info(client, requires_db, session):
    body = {"channel": "phone", "message": "Cần tư vấn thuê pin", "email": "d@example.com"}
    res = client.post("/api/v1/contact", json=body, headers=ORIGIN)
    assert res.json()["error"]["fields"] == {"phone": "required"}
    res = client.post(
        "/api/v1/contact", json={**body, "channel": "email", "newsletter": True}, headers=ORIGIN
    )
    assert res.status_code == 201
    lead = session.scalar(select(Lead))
    assert lead.payload["kind"] == "contact" and lead.payload["channel"] == "email"
    assert session.get(Subscriber, "d@example.com") is not None


def test_ticket_with_attachment(client, requires_db, session, tmp_path, monkeypatch):
    monkeypatch.setattr(get_settings(), "upload_dir", tmp_path)
    signup(client)
    files = {"attachment": ("anh.png", PNG, "image/png")}
    res = client.post("/api/v1/support-tickets", data=TICKET, files=files, headers=ORIGIN)
    assert res.status_code == 201, res.text
    body = res.json()
    assert (
        body["status"] == "new"
        and body["hasAttachment"]
        and body["location"]["slug"] == TICKET["locationSlug"]
    )
    assert body["licensePlate"] is None
    assert len(list(tmp_path.iterdir())) == 1

    listed = client.get("/api/v1/support-tickets").json()
    assert [t["id"] for t in listed] == [body["id"]]
    file = client.get(f"/api/v1/support-tickets/{body['id']}/attachment")
    assert file.status_code == 200 and file.content == PNG

    # Người khác không xem được file
    client.cookies.clear()
    signup(client, "khac@example.com")
    assert client.get(f"/api/v1/support-tickets/{body['id']}/attachment").status_code == 404
    assert client.get("/api/v1/support-tickets").json() == []


def test_ticket_validation(client, requires_db, session, tmp_path, monkeypatch):
    monkeypatch.setattr(get_settings(), "upload_dir", tmp_path)
    # Chưa đăng nhập; form không có file vẫn gửi multipart như trình duyệt
    empty = {"attachment": ("", b"", "application/octet-stream")}
    res = client.post("/api/v1/support-tickets", data=TICKET, files=empty, headers=ORIGIN)
    assert res.status_code == 401
    signup(client)
    # Đuôi .png nhưng nội dung không phải PNG; chủ đề trạm sạc mà chọn xưởng dịch vụ; thiếu tiêu đề
    files = {"attachment": ("anh.png", b"<html>", "image/png")}
    data = {**TICKET, "subject": "charging", "title": ""}
    res = client.post("/api/v1/support-tickets", data=data, files=files, headers=ORIGIN)
    assert res.status_code == 400
    assert res.json()["error"]["fields"] == {"title": "required"}
    res = client.post(
        "/api/v1/support-tickets", data={**TICKET, "subject": "charging"}, files=files, headers=ORIGIN
    )
    assert res.json()["error"]["fields"] == {"locationSlug": "invalidChoice", "attachment": "fileType"}
    files = {"attachment": ("a.exe", b"MZ", "application/octet-stream")}
    res = client.post(
        "/api/v1/support-tickets", data={**TICKET, "subject": "other"}, files=files, headers=ORIGIN
    )
    assert res.json()["error"]["fields"] == {"attachment": "fileType"}
    big = {"attachment": ("a.pdf", b"%PDF-" + b"0" * (5 * 1024 * 1024), "application/pdf")}
    res = client.post("/api/v1/support-tickets", data=TICKET, files=big, headers=ORIGIN)
    assert res.json()["error"]["fields"] == {"attachment": "fileTooLarge"}
    assert session.scalar(select(SupportTicket)) is None
    assert list(tmp_path.iterdir()) == []
