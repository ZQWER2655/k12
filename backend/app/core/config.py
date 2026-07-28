from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List
from datetime import timedelta
from pathlib import Path
import os

# backend/ 目录（本文件位于 backend/app/core/config.py）
PROJECT_ROOT = Path(__file__).resolve().parents[2]


def _load_env_file(path: Path) -> None:
    """手动加载 .env 到环境变量，避免依赖 python-dotenv 是否安装。"""
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8-sig").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k, v = k.strip(), v.strip().strip('"').strip("'")
        os.environ.setdefault(k, v)


_load_env_file(PROJECT_ROOT / ".env")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore")

    PROJECT_NAME: str = "K12 AI Tutor"
    VERSION: str = "1.0.0"
    DEBUG: bool = True

    DATABASE_URL: str = "sqlite:///./k12_ai_tutor.db"

    SECRET_KEY: str = "dev-secret-key-change-in-production-32-characters"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7

    YUANJING_BASE_URL: str = "https://maas-api.ai-yuanjing.com/openapi"
    YUANJING_API_KEY: str = ""

    OPENAI_API_KEY: str = ""
    # 文生图服务地址：留空走 OpenAI 官方；可指向兼容 OpenAI images 接口的内部/私有服务，
    # 用于绘本配图（image_generator）。配置后即可解除"绘本文有图无"的限制。
    OPENAI_BASE_URL: str = ""
    OPENAI_MODEL: str = "deepseek-v3_2"
    OPENAI_MAX_TOKENS: int = 4096
    OPENAI_TEMPERATURE: float = 0.7

    LLM_PRIMARY_MODEL: str = "deepseek-v3_2"
    LLM_SECONDARY_MODEL: str = "glm-5"
    LLM_FAST_MODEL: str = "step3.5-flash"
    LLM_CODING_MODEL: str = "minimax-m2.5"

    MAAS_MODEL: str = "deepseek-v3_2"
    MAAS_MAX_TOKENS: int = 4096
    MAAS_TEMPERATURE: float = 0.7

    EMBEDDING_MODEL: str = "qwen3-embed-0.6b"
    RERANKER_MODEL: str = "qwen3-reranker-0.6b"

    VOICE_DEFAULT_SPEAKER: str = "female_sweet"

    CODE_EXECUTOR_TIMEOUT: int = 10
    CODE_EXECUTOR_MEMORY: str = "128m"

    API_V1_STR: str = "/api/v1"

    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    CHROMA_DB_PATH: str = "./chroma_db"
    CHROMA_COLLECTION_NAME: str = "k12_ai_knowledge"
    CHROMA_PERSISTENT: bool = True

    REDIS_URL: str = "redis://localhost:6379/0"
    REDIS_ENABLED: bool = True
    REDIS_PASSWORD: str = ""

    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"

    CACHE_TTL_CONVERSATION: int = 86400
    CACHE_TTL_KNOWLEDGE_QUERY: int = 1800
    CACHE_TTL_KNOWLEDGE_POINT: int = 3600
    CACHE_TTL_LEARNING_PROGRESS: int = 21600

    RATE_LIMIT_DEFAULT: str = "60/minute"
    RATE_LIMIT_AUTH_LOGIN: str = "10/minute"
    RATE_LIMIT_AUTH_REGISTER: str = "5/minute"
    RATE_LIMIT_CHAT_MESSAGE: str = "30/minute"
    RATE_LIMIT_CODE_EXECUTE: str = "10/minute"
    RATE_LIMIT_STORYBOOK_GENERATE: str = "5/minute"

    ENCRYPTION_KEY: str = "your-encryption-key-here-32-bytes"

    SANDBOX_URL: str = "http://localhost:8002"

    model_config = SettingsConfigDict(env_file=".env", env_nested_delimiter="__")

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]

    @property
    def conversation_cache_ttl(self) -> timedelta:
        return timedelta(seconds=self.CACHE_TTL_CONVERSATION)

    @property
    def knowledge_query_cache_ttl(self) -> timedelta:
        return timedelta(seconds=self.CACHE_TTL_KNOWLEDGE_QUERY)

    @property
    def knowledge_point_cache_ttl(self) -> timedelta:
        return timedelta(seconds=self.CACHE_TTL_KNOWLEDGE_POINT)

    @property
    def learning_progress_cache_ttl(self) -> timedelta:
        return timedelta(seconds=self.CACHE_TTL_LEARNING_PROGRESS)


settings = Settings()
