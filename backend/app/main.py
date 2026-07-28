# [外部AI统一修复-UTF8编码] 进程启动即强制标准输出/错误为 UTF-8（errors=replace），
# 从根上避免 Windows GBK 控制台在打印 AI 回复（含 emoji ✨ 等）时抛 UnicodeEncodeError，
# 导致对话 / 故事 / 编程提示 / 算法讲解 / 闯关出题等所有外部 AI 功能返回 500。
import sys

if getattr(sys, "platform", "") == "win32":
    for _s in (sys.stdout, sys.stderr):
        try:
            _s.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.api.v1.router import api_router
from app.core.config import settings
from app.core.cache import init_redis
from app.core.rate_limit import init_rate_limiter, limiter
from app.core.database import init_database
import logging
import asyncio
import re

from app.core.observe import log_backend_req, log_backend_resp, log_error

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)

# [外部AI统一修复-UTF8编码] 让已存在的日志处理器也绑定到 UTF-8 标准流，
# 避免异常回溯中包含 emoji 时二次编码失败（例如全局异常处理器打印 MaaS 错误）。
for _h in logging.root.handlers:
    if isinstance(_h, logging.StreamHandler) and getattr(_h, "stream", None) in (sys.stdout, sys.stderr):
        try:
            _h.stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

logger = logging.getLogger(__name__)

security = HTTPBearer()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    description="基于大语言模型的K12 AI教学助手API服务"
)

app.add_middleware(GZipMiddleware, minimum_size=1024)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept", "X-Requested-With"],
    expose_headers=["Content-Length", "Content-Encoding", "X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset"],
)


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https:"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response


@app.middleware("http")
async def xss_protection_middleware(request: Request, call_next):
    body = await request.body()
    try:
        body_str = body.decode("utf-8")
        xss_patterns = [
            r'<script[^>]*>.*?</script>',
            r'on\w+\s*=\s*["\'].*?["\']',
            r'javascript:',
            r'vbscript:',
            r'<iframe[^>]*>',
            r'<img[^>]*src\s*=\s*["\']javascript:',
        ]
        for pattern in xss_patterns:
            if re.search(pattern, body_str, re.IGNORECASE):
                raise HTTPException(status_code=400, detail="Invalid request content")
    except UnicodeDecodeError:
        pass
    response = await call_next(request)
    return response


# 请求轨迹中间件：记录每一次进入后端的请求与响应（BACKEND_REQ / BACKEND_RESP）。
# 不读取请求体，避免泄露敏感信息，也不影响现有 XSS / 安全头中间件。
_EXCLUDED_TRACE_PREFIXES = ("/docs", "/openapi.json", "/redoc", "/uploads")
_TELEMETRY_PATH = f"{settings.API_V1_STR}/telemetry"


@app.middleware("http")
async def request_trace_middleware(request: Request, call_next):
    path = request.url.path
    if path in _EXCLUDED_TRACE_PREFIXES or path.startswith(_EXCLUDED_TRACE_PREFIXES):
        return await call_next(request)
    # telemetry 上报本身不再打印 BACKEND_REQ，避免噪声（其 USER_ACTION/NAVIGATION 由端点打印）
    if path != _TELEMETRY_PATH:
        log_backend_req(request.method, path, str(request.url.query))
    try:
        response = await call_next(request)
    except Exception as exc:  # noqa: BLE001
        log_error(f"{request.method} {path} -> {type(exc).__name__}: {str(exc)[:300]}")
        raise
    status = response.status_code
    cl = response.headers.get("content-length")
    summary = f"bytes={cl}" if cl else ""
    if path != _TELEMETRY_PATH:
        log_backend_resp(status, path, summary)
    return response


def _persist_error_log(request: Request, exc: Exception) -> None:
    """将未捕获异常写入后台日志中心表（best-effort，任何失败都不影响主流程）。"""
    try:
        import traceback as _tb

        from app.db.database import SessionLocal
        from app.models.admin_log import AdminErrorLog
        from app.core.security import decode_access_token

        user_id = None
        username = None
        auth = request.headers.get("Authorization") or request.headers.get("authorization")
        if auth and auth.lower().startswith("bearer "):
            payload = decode_access_token(auth.split(" ", 1)[1])
            if payload:
                sub = payload.get("sub")
                try:
                    user_id = int(sub) if sub is not None else None
                except (TypeError, ValueError):
                    user_id = None

        db = SessionLocal()
        try:
            log = AdminErrorLog(
                user_id=user_id,
                username=username,
                method=request.method,
                path=str(request.url.path),
                status_code=500,
                error_type=type(exc).__name__,
                summary=str(exc)[:1000],
                traceback="".join(_tb.format_exception(type(exc), exc, exc.__traceback__))[:8000],
            )
            db.add(log)
            db.commit()
        finally:
            db.close()
    except Exception as log_err:  # noqa: BLE001
        logger.warning(f"Failed to persist error log: {log_err}")


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unexpected error: {exc}", exc_info=True)
    log_error(f"{request.method} {request.url.path} -> {type(exc).__name__}: {str(exc)[:300]}")
    _persist_error_log(request, exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal Server Error"}
    )


@app.on_event("startup")
async def startup_event():
    init_database()
    # 播种静态数据（演示账号、题库、游戏化任务等）——幂等操作，不会覆盖已有数据
    try:
        from app.core.seed import seed_database
        seed_database()
        logger.info("Database seeding completed")
    except Exception as e:
        logger.warning(f"Database seeding skipped: {e}")
    try:
        from app.services.material_seed import seed_teaching_materials
        n = seed_teaching_materials()
        if n:
            logger.info(f"Seeded {n} teaching materials")
    except Exception as e:
        logger.warning(f"Teaching material seed skipped: {e}")
    try:
        await init_redis()
        logger.info("Redis initialized successfully")
    except Exception as e:
        logger.warning(f"Redis not available, running without cache: {e}")
    try:
        init_rate_limiter(app)
        logger.info("Rate limiter initialized successfully")
    except Exception as e:
        logger.warning(f"Rate limiter not available, running without rate limiting: {e}")
    logger.info("Application started successfully")


@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Application shutting down")


app.include_router(api_router, prefix=settings.API_V1_STR)

# 静态资源：后台上传文件的访问目录
import os as _os

_UPLOAD_DIR = _os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), "uploads")
_os.makedirs(_UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=_UPLOAD_DIR), name="uploads")


@app.get("/health")
async def health_check(request: Request):
    try:
        return await limiter.limit("120/minute")(lambda: {"status": "healthy", "service": settings.PROJECT_NAME, "version": settings.VERSION})()
    except Exception:
        return {"status": "healthy", "service": settings.PROJECT_NAME, "version": settings.VERSION}


@app.get("/")
async def root(request: Request):
    return {"message": f"Welcome to {settings.PROJECT_NAME} API", "docs": "/docs"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)