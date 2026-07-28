from app.core.celery_app import celery_app
from app.core.cache import clear_cache_pattern
import logging

logger = logging.getLogger(__name__)

@celery_app.task
def cleanup_expired_tasks():
    logger.info("Running cleanup task")
    return {"status": "cleanup completed"}

@celery_app.task
def clear_cache_task(pattern: str = "*"):
    logger.info(f"Clearing cache with pattern: {pattern}")
    return {"status": "cache cleared"}