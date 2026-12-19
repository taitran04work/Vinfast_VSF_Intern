"""Rate-limit cửa sổ trượt, lưu trong bộ nhớ process (SPEC §6.9).

Chỉ đúng khi Uvicorn chạy 1 worker (production chỉ 1 container api). Cần nhiều worker thì chuyển sang
bảng Postgres với cùng giao diện `hit()`.

Dùng:
    @router.post("/leads", dependencies=[Depends(rate_limit("public_form", 5, 600))])
hoặc trong endpoint, khi khoá đếm cần dữ liệu từ body:
    enforce(f"login:{client_ip(request)}:{body.email}", limit=5, window=900)
"""

import math
import threading
import time
from collections import deque
from collections.abc import Callable

from fastapi import Request

from app.errors import ApiError


class SlidingWindowLimiter:
    def __init__(self, clock: Callable[[], float] = time.monotonic) -> None:
        self._clock = clock
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()  # endpoint đồng bộ chạy trong threadpool
        self._calls = 0

    def hit(self, key: str, limit: int, window: float) -> float | None:
        """Ghi một lượt. Trả None nếu được phép, hoặc số giây phải đợi nếu đã vượt giới hạn."""
        now = self._clock()
        with self._lock:
            hits = self._hits.setdefault(key, deque())
            while hits and hits[0] <= now - window:
                hits.popleft()
            if len(hits) >= limit:
                return hits[0] + window - now
            hits.append(now)
            self._calls += 1
            if self._calls % 1000 == 0:
                self._purge(now, window)
            return None

    def _purge(self, now: float, window: float) -> None:
        # Dọn khoá không còn lượt nào trong cửa sổ, tránh phình bộ nhớ
        for key in [k for k, h in self._hits.items() if not h or h[-1] <= now - window]:
            del self._hits[key]

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


limiter = SlidingWindowLimiter()


def client_ip(request: Request) -> str:
    # Uvicorn chạy với --proxy-headers --forwarded-allow-ips=<Caddy> nên request.client đã là IP thật
    return request.client.host if request.client else "unknown"


def enforce(key: str, limit: int, window: float) -> None:
    retry_after = limiter.hit(key, limit, window)
    if retry_after is not None:
        raise ApiError(
            429,
            "rateLimited",
            "Bạn thao tác quá nhanh, vui lòng thử lại sau",
            headers={"Retry-After": str(max(1, math.ceil(retry_after)))},
        )


def rate_limit(scope: str, limit: int, window: float) -> Callable[[Request], None]:
    """Dependency giới hạn theo IP cho một nhóm endpoint."""

    def dependency(request: Request) -> None:
        enforce(f"{scope}:{client_ip(request)}", limit, window)

    return dependency
