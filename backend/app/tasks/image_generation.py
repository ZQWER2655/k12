from app.core.celery_app import celery_app
from app.services.image_generator import generate_image
import logging

logger = logging.getLogger(__name__)

@celery_app.task(bind=True, max_retries=3)
def generate_image_task(self, prompt: str, style: str = "cartoon"):
    try:
        logger.info(f"Starting image generation task: {prompt[:50]}...")
        result = generate_image(prompt, style)
        logger.info(f"Image generation completed: {result}")
        return result
    except Exception as e:
        logger.error(f"Image generation failed: {e}")
        raise self.retry(exc=e, countdown=2 ** self.request.retries)

@celery_app.task
def batch_generate_images(prompts: list, style: str = "cartoon"):
    results = []
    for i, prompt in enumerate(prompts):
        try:
            result = generate_image(prompt, style)
            results.append({"index": i, "prompt": prompt, "result": result})
        except Exception as e:
            results.append({"index": i, "prompt": prompt, "error": str(e)})
    return results