import os
import uuid
import logging
import requests
from openai import AsyncOpenAI
from app.core.config import settings

logger = logging.getLogger(__name__)

# uploads 目录：backend/uploads（与 admin/upload.py、main.py 静态挂载保持一致）
_UPLOAD_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "uploads",
)

# 儿童绘本风格映射：根据学段选择合适的画风
_STYLE_PROMPTS = {
    "primary_low": "cute cartoon style, bright colors, simple shapes, friendly characters, for kindergarten children",
    "primary_mid": "colorful cartoon illustration, clear outlines, playful style, for primary school children",
    "primary_high": "semi-realistic cartoon illustration, richer details, for older primary children",
    "middle": "detailed illustrative style, suitable for middle school students",
}
_DEFAULT_STYLE = "children's book illustration, colorful, warm and friendly"


def _build_prompt(scene_description: str, style: str = "") -> str:
    """将页面场景描述转换为儿童绘本配图提示词（内容由 scene_description 决定）"""
    style_text = _STYLE_PROMPTS.get(style, _DEFAULT_STYLE)
    base = (scene_description or "").strip()
    if not base:
        base = "a warm scene from a children's storybook"
    return (
        f"Children's storybook illustration. {style_text}. "
        f"Depict exactly the following scene: {base}. "
        f"No text, no words, no letters in the image."
    )


def save_image(image_url: str, subdir: str = "storybook_images") -> str:
    """下载远程图片并保存到本地 uploads 目录，返回可访问的本地 URL（保证刷新后仍可加载）"""
    try:
        upload_dir = os.path.join(_UPLOAD_DIR, subdir)
        os.makedirs(upload_dir, exist_ok=True)
        filename = f"{uuid.uuid4().hex}.png"
        resp = requests.get(image_url, timeout=30)
        resp.raise_for_status()
        with open(os.path.join(upload_dir, filename), "wb") as f:
            f.write(resp.content)
        return f"/uploads/{subdir}/{filename}"
    except Exception as e:
        logger.error(f"save_image failed: {e}")
        return image_url  # 兜底：返回原始（真实）URL


async def generate_image(scene_description: str, style: str = "") -> str | None:
    """
    根据场景描述生成与页面文字内容相关的儿童绘本配图。

    仅当配置了真实可用的图像生成服务（OPENAI_API_KEY，或兼容 OpenAI 图像接口的
    OPENAI_BASE_URL）时才生成；否则返回 None。绝不会返回写死的模板图 / 随机图 / 死链占位图。
    """
    api_key = getattr(settings, "OPENAI_API_KEY", "") or os.getenv("OPENAI_API_KEY")
    if not api_key:
        logger.info("未配置可用的图像生成服务（OPENAI_API_KEY 为空），跳过配图生成（不伪造图片）")
        return None
    try:
        client = AsyncOpenAI(
            api_key=api_key,
            base_url=getattr(settings, "OPENAI_BASE_URL", None) or None,
        )
        prompt = _build_prompt(scene_description, style)
        response = await client.images.generate(
            model="dall-e-3",
            prompt=prompt,
            n=1,
            size="1024x1024",
            quality="standard",
        )
        url = response.data[0].url
        if not url:
            return None
        # 持久化到本地，保证刷新后仍可加载
        return save_image(url)
    except Exception as e:
        logger.error(f"图像生成失败: {e}")
        return None


async def generate_cover_image(scene_description: str, style: str = "") -> str | None:
    """生成绘本封面图，同样基于场景描述，无服务时返回 None。"""
    return await generate_image(scene_description, style)
