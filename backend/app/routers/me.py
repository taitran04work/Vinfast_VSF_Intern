"""Thông tin người dùng đang đăng nhập (F-42). PATCH /me và /me/newsletter thêm ở T-29 (B4)."""

from fastapi import APIRouter, Depends

from app.deps import current_user
from app.models import User
from app.schemas.auth import UserOut

router = APIRouter(prefix="/me", tags=["me"])


@router.get("", response_model=UserOut)
def get_me(user: User = Depends(current_user)) -> User:
    return user
