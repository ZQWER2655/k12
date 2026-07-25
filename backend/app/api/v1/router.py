from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.grades import router as grades_router
from app.api.v1.knowledge import router as knowledge_router
from app.api.v1.learning import router as learning_router
from app.api.v1.coding import router as coding_router
from app.api.v1.materials import router as materials_router
from app.api.v1.animation import router as animation_router
from app.api.v1.storybook import router as storybook_router
from app.api.v1.chat import router as chat_router
from app.api.v1.quiz import router as quiz_router
from app.api.v1.error_book import router as error_book_router
from app.api.v1.community import router as community_router
from app.api.v1.gamification import router as gamification_router
from app.api.v1.admin import admin_router
from app.api.v1.telemetry import router as telemetry_router

api_router = APIRouter()

api_router.include_router(auth_router)
api_router.include_router(grades_router)
api_router.include_router(chat_router)
api_router.include_router(knowledge_router)
api_router.include_router(learning_router)
api_router.include_router(coding_router)
api_router.include_router(materials_router)
api_router.include_router(animation_router)
api_router.include_router(storybook_router)
api_router.include_router(quiz_router)
api_router.include_router(error_book_router)
api_router.include_router(community_router)
api_router.include_router(gamification_router)
api_router.include_router(admin_router)
api_router.include_router(telemetry_router)


@api_router.get("/")
async def api_root():
    return {"message": "Welcome to K12 AI Teaching Assistant API v1"}