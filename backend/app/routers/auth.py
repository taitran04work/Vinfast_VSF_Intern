"""Xác thực (F-03, SPEC §6.4). Lỗi theo trường dùng mã client dịch được: emailTaken, passwordMismatch…"""

import logging
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deps import current_user
from app.errors import ApiError
from app.models import PasswordResetToken, User
from app.ratelimit import client_ip, enforce, rate_limit
from app.schemas.auth import (
    ChangePasswordIn,
    ForgotPasswordIn,
    ForgotPasswordOut,
    LoginIn,
    OkOut,
    RegisterIn,
    ResetPasswordIn,
    UserOut,
)
from app.security import (
    Session as AuthSession,
)
from app.security import (
    clear_session_cookie,
    hash_password,
    hash_token,
    new_reset_token,
    read_session,
    start_session,
    verify_password,
)
from app.services.marketing import subscribe

router = APIRouter(prefix="/auth", tags=["auth"])
log = logging.getLogger("app.auth")

RESET_TTL = timedelta(minutes=30)


def _invalid(fields: dict[str, str]) -> ApiError:
    return ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", fields)


def _session_of(user: User) -> AuthSession:
    return AuthSession(user_id=str(user.id), role=user.role, version=user.session_version)


@router.post(
    "/register",
    response_model=UserOut,
    status_code=201,
    dependencies=[Depends(rate_limit("register", 3, 3600))],
)
def register(body: RegisterIn, response: Response, db: Session = Depends(get_db)) -> User:
    fields = {}
    if body.confirm_password != body.password:
        fields["confirmPassword"] = "passwordMismatch"
    if not body.consent:
        fields["consent"] = "consentRequired"
    if fields:
        raise _invalid(fields)
    if db.scalar(select(User.id).where(User.email == body.email)):
        raise _invalid({"email": "emailTaken"})

    user = User(
        name=body.name.strip(),
        email=body.email,
        password_hash=hash_password(body.password),
        newsletter=body.newsletter,
    )
    db.add(user)
    if body.newsletter:
        subscribe(db, body.email, locale=body.locale, source="register")
    db.commit()
    start_session(response, _session_of(user), remember=False)
    return user


@router.post("/login", response_model=UserOut)
def login(body: LoginIn, request: Request, response: Response, db: Session = Depends(get_db)) -> User:
    enforce(f"login:{client_ip(request)}:{body.email}", limit=5, window=900)
    user = db.scalar(select(User).where(User.email == body.email))
    # Sai email hay sai mật khẩu đều cùng một lỗi; không có user vẫn chạy bcrypt (thời gian như nhau)
    if not verify_password(body.password, user.password_hash if user else None) or user is None:
        raise ApiError(401, "invalidCredentials", "Email hoặc mật khẩu không đúng")
    start_session(response, _session_of(user), remember=body.remember)
    return user


@router.post("/logout", status_code=204)
def logout(response: Response) -> Response:
    clear_session_cookie(response)
    response.status_code = 204
    return response


@router.post("/forgot-password", response_model=ForgotPasswordOut, status_code=202)
def forgot_password(
    body: ForgotPasswordIn, request: Request, db: Session = Depends(get_db)
) -> ForgotPasswordOut:
    enforce(f"forgot:ip:{client_ip(request)}", limit=3, window=3600)
    enforce(f"forgot:email:{body.email}", limit=3, window=3600)
    settings = get_settings()
    out = ForgotPasswordOut(message="Nếu email đã đăng ký, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu")

    user = db.scalar(select(User).where(User.email == body.email))
    if user is None:
        return out
    token, digest = new_reset_token()
    db.add(PasswordResetToken(user_id=user.id, token_hash=digest, expires_at=datetime.now(UTC) + RESET_TTL))
    db.commit()
    url = f"{settings.site_url}/{body.locale}/dat-lai-mat-khau?token={token}"
    # Bản demo không gửi email (SPEC §9): link nằm trong log server; ngoài production trả luôn để hiện lên màn hình
    log.info("password_reset_link user=%s url=%s", user.id, url)
    if not settings.is_production:
        out.reset_url = url
    return out


@router.post("/reset-password", response_model=OkOut)
def reset_password(body: ResetPasswordIn, request: Request, db: Session = Depends(get_db)) -> OkOut:
    enforce(f"reset:{client_ip(request)}", limit=10, window=3600)
    if body.confirm_password != body.password:
        raise _invalid({"confirmPassword": "passwordMismatch"})
    now = datetime.now(UTC)
    record = db.scalar(
        select(PasswordResetToken)
        .where(
            PasswordResetToken.token_hash == hash_token(body.token),
            PasswordResetToken.used_at.is_(None),
            PasswordResetToken.expires_at > now,
        )
        .with_for_update()
    )
    if record is None:
        raise ApiError(400, "resetTokenInvalid", "Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn")
    user = db.get(User, record.user_id)
    assert user is not None  # noqa: S101 - khoá ngoại ON DELETE CASCADE nên luôn có
    user.password_hash = hash_password(body.password)
    user.session_version += 1
    # Mọi link đặt lại còn lại của user này cũng hết hiệu lực
    db.execute(
        update(PasswordResetToken)
        .where(PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None))
        .values(used_at=now)
    )
    db.commit()
    return OkOut()


@router.post("/change-password", response_model=OkOut)
def change_password(
    body: ChangePasswordIn,
    request: Request,
    response: Response,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> OkOut:
    enforce(f"change_password:{user.id}", limit=5, window=900)
    if body.confirm_password != body.new_password:
        raise _invalid({"confirmPassword": "passwordMismatch"})
    if not verify_password(body.current_password, user.password_hash):
        raise _invalid({"currentPassword": "passwordIncorrect"})
    user.password_hash = hash_password(body.new_password)
    user.session_version += 1  # đăng xuất mọi thiết bị khác
    db.commit()
    current = read_session(request)
    start_session(response, _session_of(user), remember=bool(current and current.remember))
    return OkOut()
