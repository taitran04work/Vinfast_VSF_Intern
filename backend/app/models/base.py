import uuid
from datetime import datetime

from sqlalchemy import DateTime, MetaData, Uuid, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

# Đặt tên constraint cố định để Alembic autogenerate ra migration ổn định giữa các máy
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}

# Namespace cố định để id danh mục sinh từ slug (uuid5) giống nhau ở mọi môi trường: seed upsert theo id
CATALOG_NAMESPACE = uuid.UUID("6b1f3c9e-6a52-4d1e-9a3f-1f0b7c2a9d40")


def catalog_id(*parts: str) -> uuid.UUID:
    """Id ổn định cho bản ghi danh mục, vd catalog_id("model", "vf-8")."""
    return uuid.uuid5(CATALOG_NAMESPACE, ":".join(parts))


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class UuidPk:
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)


class Timestamps:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class CreatedAt:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


def enum_check(column: str, values: tuple[str, ...]) -> str:
    """Biểu thức CHECK cho cột chuỗi có tập giá trị cố định (không dùng enum gốc của Postgres cho dễ migrate)."""
    allowed = ", ".join(f"'{v}'" for v in values)
    return f'"{column}" IN ({allowed})'
