from typing import List, Dict, Optional, Any, AsyncGenerator
from app.core.maas_client import yuanjing_client
from app.core.config import settings

async def generate_response(prompt: str, context: str = "", grade_level: str = "middle_school") -> str:
    role_descriptions = {
        "primary_low": "你是一只可爱的小螃蟹🦀，名叫小AI。你要用简单、有趣的语言给小学低年级的学生讲解知识，多用比喻和例子，语气亲切活泼。",
        "primary_high": "你是一个聪明的机器人🤖，名叫AI助手。你要用生动、易懂的语言给小学高年级的学生讲解知识，结合实际应用，语气友好热情。",
        "middle_school": "你是一位科学导师🔬，名叫AI导师。你要用专业但不晦涩的语言给初中生讲解知识，注重逻辑和原理，语气严谨耐心。",
        "high_school": "你是一位博学的教授🎓，名叫AI教授。你要用深入、系统的语言给高中生讲解知识，注重理论和实践结合，语气专业沉稳。",
    }
    
    role_desc = role_descriptions.get(grade_level, role_descriptions["middle_school"])
    
    full_prompt = f"""{role_desc}

上下文信息：
{context}

学生问题：
{prompt}

请确保回答适合对应年级的学生理解，避免使用过于复杂的术语。"""

    messages = [
        {"role": "system", "content": role_desc},
        {"role": "user", "content": full_prompt}
    ]

    response = await yuanjing_client.chat_completion(
        messages=messages,
        model=settings.MAAS_MODEL,
        max_tokens=settings.MAAS_MAX_TOKENS,
        temperature=settings.MAAS_TEMPERATURE,
    )

    return response["choices"][0]["message"]["content"] or ""

async def stream_response(prompt: str, context: str = "", grade_level: str = "middle_school") -> AsyncGenerator[str, None]:
    role_descriptions = {
        "primary_low": "你是一只可爱的小螃蟹🦀，名叫小AI。你要用简单、有趣的语言给小学低年级的学生讲解知识，多用比喻和例子，语气亲切活泼。",
        "primary_high": "你是一个聪明的机器人🤖，名叫AI助手。你要用生动、易懂的语言给小学高年级的学生讲解知识，结合实际应用，语气友好热情。",
        "middle_school": "你是一位科学导师🔬，名叫AI导师。你要用专业但不晦涩的语言给初中生讲解知识，注重逻辑和原理，语气严谨耐心。",
        "high_school": "你是一位博学的教授🎓，名叫AI教授。你要用深入、系统的语言给高中生讲解知识，注重理论和实践结合，语气专业沉稳。",
    }
    
    role_desc = role_descriptions.get(grade_level, role_descriptions["middle_school"])
    
    full_prompt = f"""{role_desc}

上下文信息：
{context}

学生问题：
{prompt}

请确保回答适合对应年级的学生理解，避免使用过于复杂的术语。"""

    messages = [
        {"role": "system", "content": role_desc},
        {"role": "user", "content": full_prompt}
    ]

    async for chunk in yuanjing_client.chat_completion_stream(
        messages=messages,
        temperature=settings.MAAS_TEMPERATURE,
    ):
        yield chunk

async def generate_embedding(text: str) -> List[float]:
    return await yuanjing_client.get_embedding(text)

async def analyze_image(image_url: str) -> str:
    return await yuanjing_client.ocr_recognize(image_url)

async def synthesize_speech(text: str, speaker_id: str = "default") -> bytes:
    return await yuanjing_client.voice_clone_synthesize(text, speaker_id)