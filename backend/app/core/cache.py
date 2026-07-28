from functools import wraps
from typing import Any, Optional, Callable, TypeVar
import json
import hashlib
from redis import asyncio as aioredis
from redis.exceptions import RedisError
from app.core.config import settings
from datetime import timedelta

T = TypeVar('T')

redis_client: Optional[aioredis.Redis] = None

async def init_redis():
    global redis_client
    try:
        redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            socket_timeout=5,
            socket_connect_timeout=5,
            health_check_interval=30
        )
        await redis_client.ping()
    except RedisError:
        redis_client = None

def generate_cache_key(prefix: str, *args: Any, **kwargs: Any) -> str:
    key_components = [prefix]
    for arg in args:
        if isinstance(arg, (str, int, float, bool)):
            key_components.append(str(arg))
        elif arg is None:
            key_components.append("null")
        else:
            key_components.append(hashlib.md5(json.dumps(arg, sort_keys=True).encode()).hexdigest()[:16])
    for k, v in sorted(kwargs.items()):
        if isinstance(v, (str, int, float, bool)):
            key_components.append(f"{k}={v}")
        elif v is None:
            key_components.append(f"{k}=null")
        else:
            key_components.append(f"{k}={hashlib.md5(json.dumps(v, sort_keys=True).encode()).hexdigest()[:16]}")
    return ":".join(key_components)

async def get_cache(key: str) -> Optional[Any]:
    if redis_client is None:
        return None
    try:
        value = await redis_client.get(key)
        if value is not None:
            try:
                return json.loads(value)
            except json.JSONDecodeError:
                return value
        return None
    except RedisError:
        return None

async def set_cache(key: str, value: Any, ttl: Optional[timedelta] = None):
    if redis_client is None:
        return
    try:
        serialized_value = json.dumps(value)
        if ttl:
            await redis_client.setex(key, int(ttl.total_seconds()), serialized_value)
        else:
            await redis_client.set(key, serialized_value)
    except RedisError:
        pass

async def delete_cache(key: str):
    if redis_client is None:
        return
    try:
        await redis_client.delete(key)
    except RedisError:
        pass

async def clear_cache_pattern(pattern: str):
    if redis_client is None:
        return
    try:
        keys = await redis_client.keys(pattern)
        if keys:
            await redis_client.delete(*keys)
    except RedisError:
        pass

def cache(ttl: timedelta, prefix: str = "cache"):
    def decorator(func: Callable[..., Any]) -> Callable[..., Any]:
        @wraps(func)
        async def wrapper(*args: Any, **kwargs: Any) -> Any:
            key = generate_cache_key(prefix, *args, **kwargs)
            cached_result = await get_cache(key)
            if cached_result is not None:
                return cached_result
            result = await func(*args, **kwargs)
            await set_cache(key, result, ttl)
            return result
        return wrapper
    return decorator

class ConversationCache:
    PREFIX = "conversation"
    
    @classmethod
    async def get_context(cls, conversation_id: str) -> Optional[Any]:
        key = generate_cache_key(cls.PREFIX, conversation_id, "context")
        return await get_cache(key)
    
    @classmethod
    async def set_context(cls, conversation_id: str, context: Any, ttl: timedelta = timedelta(hours=24)):
        key = generate_cache_key(cls.PREFIX, conversation_id, "context")
        await set_cache(key, context, ttl)
    
    @classmethod
    async def delete_context(cls, conversation_id: str):
        key = generate_cache_key(cls.PREFIX, conversation_id, "context")
        await delete_cache(key)

class KnowledgeCache:
    PREFIX = "knowledge"
    
    @classmethod
    async def get_query_result(cls, query: str, knowledge_points: list = None) -> Optional[Any]:
        key = generate_cache_key(cls.PREFIX, "query", query, knowledge_points=knowledge_points)
        return await get_cache(key)
    
    @classmethod
    async def set_query_result(cls, query: str, result: Any, knowledge_points: list = None, ttl: timedelta = timedelta(minutes=30)):
        key = generate_cache_key(cls.PREFIX, "query", query, knowledge_points=knowledge_points)
        await set_cache(key, result, ttl)
    
    @classmethod
    async def get_knowledge_point(cls, point_id: str) -> Optional[Any]:
        key = generate_cache_key(cls.PREFIX, "point", point_id)
        return await get_cache(key)
    
    @classmethod
    async def set_knowledge_point(cls, point_id: str, data: Any, ttl: timedelta = timedelta(hours=1)):
        key = generate_cache_key(cls.PREFIX, "point", point_id)
        await set_cache(key, data, ttl)
    
    @classmethod
    async def clear_all(cls):
        await clear_cache_pattern(f"{cls.PREFIX}:*")

class LearningCache:
    PREFIX = "learning"
    
    @classmethod
    async def get_user_progress(cls, user_id: str) -> Optional[Any]:
        key = generate_cache_key(cls.PREFIX, "progress", user_id)
        return await get_cache(key)
    
    @classmethod
    async def set_user_progress(cls, user_id: str, progress: Any, ttl: timedelta = timedelta(hours=6)):
        key = generate_cache_key(cls.PREFIX, "progress", user_id)
        await set_cache(key, progress, ttl)
    
    @classmethod
    async def invalidate_user_progress(cls, user_id: str):
        key = generate_cache_key(cls.PREFIX, "progress", user_id)
        await delete_cache(key)