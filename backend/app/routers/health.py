import os
from typing import Literal

from fastapi import APIRouter, Response

from app import db
from app.schemas.common import ApiOut

router = APIRouter(tags=["health"])


class HealthOut(ApiOut):
    status: Literal["ok", "degraded"]
    db: Literal["ok", "down"]
    version: str


@router.get("/health", response_model=HealthOut)
def health(response: Response) -> HealthOut:
    """Cho Docker healthcheck và deploy.sh: DB không trả lời (timeout 2 giây) thì 503."""
    db_ok = db.ping()
    if not db_ok:
        response.status_code = 503
    return HealthOut(
        status="ok" if db_ok else "degraded",
        db="ok" if db_ok else "down",
        version=os.environ.get("GIT_SHA", "dev"),
    )
