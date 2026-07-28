import os
import uuid
import json
import re
import logging
from pathlib import Path
from typing import Dict, List, Any, Optional
from app.services.image_generator import generate_image
from app.core.maas_client import yuanjing_client
from app.core.config import settings

_UPLOAD_ROOT = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "uploads"
)


logger = logging.getLogger(__name__)


class StoryGenerator:
    # [④] 真实调用联通元景 MaaS 生成绘本；MaaS 未配置或调用失败时抛错，绝不伪造/占位内容
    async def generate_story(
        self,
        topic: str,
        grade_level: str = "primary_low",
        num_pages: int = 8,
    ) -> Dict[str, Any]:
        grade_label = {
            "primary_low": "小学低年级",
            "primary_high": "小学高年级",
            "middle_school": "初中",
            "high_school": "高中",
        }.get(grade_level, "小学")

        system_prompt = (
            "你是一位儿童绘本作家。请根据用户给定的主题与学段，创作一本适合该学段学生阅读的绘本。"
            "要求：内容积极健康、语言生动、富有想象力与教育意义；每页包含一段正文 text 与一句画面描述 scene_description。"
            "严格只输出一个 JSON 对象，格式：{\"title\": string, \"pages\": [{\"text\": string, \"scene_description\": string}, ...]}，"
            "不要包含任何解释文字或 Markdown 代码块标记。"
        )
        user_prompt = f"主题：{topic}\n学段：{grade_label}\n页数：{num_pages}"

        # 真实请求 MaaS；异常直接向上抛出，由路由层统一捕获返回友好错误
        response = await yuanjing_client.chat_completion(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            model=settings.MAAS_MODEL,
            temperature=0.9,
            max_tokens=settings.MAAS_MAX_TOKENS,
        )
        content = response["choices"][0]["message"]["content"] or ""
        story = _parse_story_json(content)

        story_id = str(uuid.uuid4())[:8]
        pages: List[Dict[str, Any]] = []
        for i, page in enumerate(story["pages"][:num_pages]):
            # 配图基于页面场景描述真实生成；无可用图像服务时为 None（绝不伪造图片）
            image_url = await self._generate_page_image(
                page.get("scene_description", "") or page.get("text", ""), grade_level
            )
            pages.append({
                "page": str(i + 1),
                "text": page.get("text", ""),
                "scene_description": page.get("scene_description", ""),
                "image_url": image_url,
            })

        return {
            "id": story_id,
            "title": story.get("title") or f"关于{topic}的故事",
            "topic": topic,
            "grade_level": grade_level,
            "pages": pages,
        }

    async def _generate_page_image(self, scene_description: str, style: str = "") -> Optional[str]:
        """根据场景描述生成配图；无可用图像服务或失败时返回 None（不伪造）。"""
        try:
            return await generate_image(scene_description, style=style)
        except Exception as e:
            logger.warning(f"配图生成跳过: {e}")
            return None

    async def generate_tts(self, text: str, voice_type: str = "child") -> str:
        # [③] 真实调用 MaaS 声音克隆语音合成；失败返回空串（不伪造音频）。
        # voice_clone_synthesize(text, speaker_id) 返回音频字节，持久化后返回可访问 URL。
        speaker_id = getattr(settings, "VOICE_DEFAULT_SPEAKER", "female_sweet")
        try:
            audio_bytes = await yuanjing_client.voice_clone_synthesize(
                text=text,
                speaker_id=speaker_id,
            )
            if not audio_bytes:
                return ""
            audio_dir = Path(_UPLOAD_ROOT) / "audio"
            audio_dir.mkdir(parents=True, exist_ok=True)
            fname = f"{uuid.uuid4().hex}.mp3"
            (audio_dir / fname).write_bytes(audio_bytes)
            return f"/uploads/audio/{fname}"
        except Exception as e:
            print(f"TTS generation failed: {e}")
            return ""

    async def generate_audio_for_pages(self, story_id: str, pages: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        for page in pages:
            page["audio_url"] = await self.generate_tts(page["text"])
        return pages


def _parse_story_json(content: str) -> Dict[str, Any]:
    """从模型返回中解析绘本 JSON；失败抛错（不伪造占位内容）。"""
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", content.strip(), flags=re.IGNORECASE)
    try:
        data = json.loads(cleaned)
    except Exception as e:
        raise ValueError(f"绘本内容解析失败: {e}")
    if not data.get("pages"):
        raise ValueError("模型未返回任何分页内容")
    if not isinstance(data["pages"], list):
        raise ValueError("绘本 pages 字段格式错误")
    return data


story_generator = StoryGenerator()
