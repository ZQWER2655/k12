from app.core.celery_app import celery_app
from app.services.story_generator import generate_story
import logging

logger = logging.getLogger(__name__)

@celery_app.task(bind=True, max_retries=2)
def generate_story_task(self, topic: str, grade_level: str = "primary", page_count: int = 5):
    try:
        logger.info(f"Starting story generation task: {topic}")
        result = generate_story(topic, grade_level, page_count)
        logger.info(f"Story generation completed")
        return result
    except Exception as e:
        logger.error(f"Story generation failed: {e}")
        raise self.retry(exc=e, countdown=5 ** self.request.retries)