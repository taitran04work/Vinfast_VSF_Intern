"""Danh mục công khai cho Next.js (SPEC §6.1): xe đang bán, địa điểm, biểu phí, gói vay.

Next.js gọi endpoint này trong hàm "use cache" (gắn tag "catalog"); admin lưu xong thì Next.js làm mới tag.
Cùng dạng với file data/catalog/*.json để Next.js dùng file đó làm dữ liệu dự phòng lúc build (chưa có API).
"""

from typing import Any

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.db import get_db
from app.services.catalog import catalog_json

router = APIRouter(tags=["catalog"])


@router.get("/catalog")
def get_catalog(response: Response, db: Session = Depends(get_db)) -> dict[str, Any]:
    response.headers["Cache-Control"] = "no-store"
    return catalog_json(db)
