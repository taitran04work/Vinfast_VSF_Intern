"""Dependency kiểm tra phiên và quyền (SPEC §6.4, §6.5). Dùng ở router:

def endpoint(user: User = Depends(current_user)): ...
@router.get(..., dependencies=[Depends(require_admin)])
"""

import uuid

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.db import get_db
from app.errors import ApiError
from app.models import User
from app.security import read_session


def optional_user(request: Request, db: Session = Depends(get_db)) -> User | None:
    """User của phiên hiện tại, hoặc None nếu chưa đăng nhập / token sai / phiên đã bị thu hồi."""
    session = read_session(request)
    if session is None:
        return None
    try:
        user = db.get(User, uuid.UUID(session.user_id))
    except ValueError:
        return None
    # Đổi/đặt lại mật khẩu làm tăng session_version: token cũ không còn hiệu lực
    if user is None or user.session_version != session.version:
        return None
    return user


def current_user(user: User | None = Depends(optional_user)) -> User:
    if user is None:
        raise ApiError(401, "unauthorized", "Vui lòng đăng nhập")
    return user


def require_admin(user: User = Depends(current_user)) -> User:
    if user.role != "admin":
        raise ApiError(403, "forbidden", "Không có quyền truy cập")
    return user
