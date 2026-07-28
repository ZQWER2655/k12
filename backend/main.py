from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from app.api.v1.router import api_router
from app.core.config import settings
from app.core.cache import init_redis
from app.core.rate_limit import init_rate_limiter, limiter
from app.db.database import init_database
import logging
import asyncio
import re
from urllib.parse import urlparse

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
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
    allow_headers=["Authorization", "Content-Type", "Accept"],
    expose_headers=["Content-Length", "Content-Encoding", "X-RateLimit-Limit", "X-RateLimit-Remaining"],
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

@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    # Pass through the framework's status codes (401/403/404/422...) with a
    # consistent JSON body instead of being swallowed by the generic handler.
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
        headers=getattr(exc, "headers", None),
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"detail": "请求参数校验失败", "errors": exc.errors()},
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Only reaches here for non-HTTP (unexpected) errors -> 500.
    logger.error(f"Unexpected error: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "服务器内部错误，请稍后重试"},
    )


@app.on_event("startup")
async def startup_event():
    init_database()
    try:
        from app.core.seed import seed_database
        seed_database()
        logger.info("Static data seeding finished")
    except Exception as e:
        logger.warning(f"Seeding skipped: {e}")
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

# reload-trigger