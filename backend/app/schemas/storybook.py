from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class StoryPageCreate(BaseModel):
    page_number: int
    text: str
    scene_description: Optional[str] = None
    image_url: Optional[str] = None
    audio_url: Optional[str] = None

class StoryPageResponse(BaseModel):
    id: str
    storybook_id: str
    page_number: int
    text: str
    scene_description: Optional[str] = None
    image_url: Optional[str] = None
    audio_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class StorybookCreate(BaseModel):
    topic: str
    grade_level: Optional[str] = "primary_low"

class StorybookResponse(BaseModel):
    id: str
    user_id: str
    title: str
    topic: str
    grade_level: str
    is_shared: bool
    pages: List[StoryPageResponse]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class StorybookListResponse(BaseModel):
    id: str
    title: str
    topic: str
    grade_level: str
    is_shared: bool
    page_count: int
    created_at: datetime

    class Config:
        from_attributes = True

class TTSResponse(BaseModel):
    audio_url: str
    page_id: str
