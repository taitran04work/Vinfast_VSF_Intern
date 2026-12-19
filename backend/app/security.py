"""Mật khẩu, token phiên và cookie (SPEC §6.4).

Dependency `current_user` / `require_admin` cần bảng User nên được thêm ở T-21 (B2), dựa trên
`read_session()` ở đây.
"""

import hashlib
import secrets
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from functools import lru_cache

import bcrypt
import jwt
from fastapi import Request, Response

from app.config import get_settings

SESSION_COOKIE = "vf_session"
BCRYPT_ROUNDS = 10
JWT_ALGORITHM = "HS256"
SESSION_TTL = timedelta(days=1)
REMEMBER_TTL = timedelta(days=30)


# --- Mật khẩu ---


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=BCRYPT_ROUNDS)).decode()


@lru_cache(maxsize=1)
def _dummy_hash() -> bytes:
    return bcrypt.hashpw(secrets.token_bytes(16), bcrypt.gensalt(rounds=BCRYPT_ROUNDS))


def verify_password(password: str, password_hash: str | None) -> bool:
    """So mật khẩu. Không có user (hash None) vẫn chạy bcrypt để thời gian phản hồi như nhau."""
    pw = password.encode()[:72]
    if password_hash is None:
        bcrypt.checkpw(pw, _dummy_hash())
        return False
    try:
        return bcrypt.checkpw(pw, password_hash.encode())
    except ValueError:
        return False


# --- Token đặt lại mật khẩu: gửi token cho người dùng, DB chỉ lưu SHA-256 ---


def new_reset_token() -> tuple[str, str]:
    token = secrets.token_urlsafe(32)
    return token, hash_token(token)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


# --- Phiên đăng nhập: JWT HS256 trong cookie httpOnly ---


@dataclass(frozen=True)
class Session:
    user_id: str
    role: str
    version: int
    remember: bool = False


def create_session_token(session: Session, *, remember: bool, now: datetime | None = None) -> str:
    issued = now or datetime.now(UTC)
    payload = {
        "sub": session.user_id,
        "role": session.role,
        "ver": session.version,
        "rem": remember,
        "iat": issued,
        "exp": issued + (REMEMBER_TTL if remember else SESSION_TTL),
    }
    return jwt.encode(payload, get_settings().auth_secret, algorithm=JWT_ALGORITHM)


def decode_session_token(token: str) -> Session | None:
    try:
        data = jwt.decode(
            token,
            get_settings().auth_secret,
            algorithms=[JWT_ALGORITHM],
            options={"require": ["sub", "exp", "ver"]},
        )
        return Session(
            user_id=str(data["sub"]),
            role=str(data.get("role", "user")),
            version=int(data["ver"]),
            remember=bool(data.get("rem", False)),
        )
    except (jwt.InvalidTokenError, ValueError, TypeError):
        return None


def read_session(request: Request) -> Session | None:
    """Đọc và xác minh cookie phiên. Chưa so với DB (session_version) — việc đó của current_user."""
    token = request.cookies.get(SESSION_COOKIE)
    return decode_session_token(token) if token else None


def start_session(response: Response, session: Session, *, remember: bool) -> None:
    """Cấp token mới và đặt cookie (đăng nhập, đăng ký, sau khi đổi mật khẩu)."""
    set_session_cookie(response, create_session_token(session, remember=remember), remember=remember)


def set_session_cookie(response: Response, token: str, *, remember: bool) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        token,
        # Không ghi nhớ -> cookie phiên (mất khi đóng trình duyệt); token vẫn tự hết hạn sau 1 ngày
        max_age=int(REMEMBER_TTL.total_seconds()) if remember else None,
        httponly=True,
        secure=get_settings().is_production,
        samesite="lax",
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        SESSION_COOKIE, path="/", httponly=True, secure=get_settings().is_production, samesite="lax"
    )
