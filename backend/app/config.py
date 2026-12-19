"""Cấu hình đọc từ biến môi trường (SPEC §6.11). Đọc một lần, kiểm tra ngay lúc khởi động."""

from functools import lru_cache
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_SECRET = "dev-only-secret-change-me"  # noqa: S105 - giá trị mặc định cho dev, bị chặn ở production


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    env: Literal["development", "test", "production"] = "development"
    # Dùng chung chuỗi với docker-compose (postgresql://...); tự đổi sang driver psycopg 3
    database_url: str = "postgresql://vinfast:vinfast@localhost:5434/vinfast"
    auth_secret: str = DEV_SECRET
    # Origin của site (Next.js). Request ghi phải có header Origin trùng giá trị này (SPEC §6.4)
    site_url: str = "http://localhost:3000"
    upload_dir: Path = Path("/data/uploads")
    # Danh mục JSON dùng chung với Next.js (SPEC §6.1). Docker đặt CATALOG_DIR=/app/data/catalog
    catalog_dir: Path = Path(__file__).resolve().parents[2] / "data" / "catalog"
    # Chỉ dùng khi seed: thiếu thì không tạo tài khoản demo/admin (SPEC §6.10)
    seed_demo_password: str | None = None
    seed_admin_password: str | None = None

    @field_validator("database_url")
    @classmethod
    def _use_psycopg(cls, v: str) -> str:
        for prefix in ("postgresql://", "postgres://"):
            if v.startswith(prefix):
                return "postgresql+psycopg://" + v[len(prefix) :]
        return v

    @field_validator("site_url")
    @classmethod
    def _origin_only(cls, v: str) -> str:
        parts = urlsplit(v)
        if not parts.scheme or not parts.netloc:
            raise ValueError("SITE_URL phải có dạng https://ten-mien")
        return f"{parts.scheme}://{parts.netloc}"

    @model_validator(mode="after")
    def _check_production(self) -> "Settings":
        if self.env == "production" and (self.auth_secret == DEV_SECRET or len(self.auth_secret) < 32):
            raise ValueError(
                "AUTH_SECRET phải dài ít nhất 32 ký tự và khác giá trị mặc định khi ENV=production"
            )
        return self

    @property
    def is_production(self) -> bool:
        return self.env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
