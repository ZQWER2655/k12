import random
from typing import Optional
import uuid

class ImageService:
    def __init__(self):
        self.base_url = "https://picsum.photos"
        self.education_seeds = [
            "school", "classroom", "teacher", "students", "books", "library",
            "computer", "robot", "science", "nature", "animals", "space",
            "adventure", "magic", "friends", "family", "playground", "garden",
            "ocean", "forest", "mountain", "castle", "rainbow", "stars",
            "sun", "moon", "clouds", "flowers", "trees", "season"
        ]

    def generate_image_url(self, story_id: str, page_num: int, width: int = 600, height: int = 400) -> str:
        seed = f"{story_id}_{page_num}_{self._get_random_seed()}"
        return f"{self.base_url}/seed/{seed}/{width}/{height}"

    def generate_cover_image(self, story_id: str, width: int = 300, height: int = 400) -> str:
        seed = f"cover_{story_id}"
        return f"{self.base_url}/seed/{seed}/{width}/{height}"

    def _get_random_seed(self) -> str:
        return random.choice(self.education_seeds)

    async def generate_image(self, scene_description: str, width: int = 600, height: int = 400) -> str:
        seed = f"{scene_description[:30]}_{uuid.uuid4().hex[:8]}"
        return f"{self.base_url}/seed/{seed}/{width}/{height}"

    async def generate_images_for_pages(
        self,
        story_id: str,
        scene_descriptions: list,
        width: int = 600,
        height: int = 400
    ) -> list:
        return [
            self.generate_image_url(story_id, i + 1, width, height)
            for i in range(len(scene_descriptions))
        ]


image_service = ImageService()