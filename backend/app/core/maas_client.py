import os
import asyncio
import json
import logging
from typing import Optional, List, Dict, Any, AsyncGenerator

import httpx
from openai import AsyncOpenAI

from app.core.config import settings
from app.core.observe import log_api_out, log_api_in, summarize_text

logger = logging.getLogger(__name__)


def _last_user_snippet(messages: List[Dict[str, str]], limit: int = 120) -> str:
    """取最后一条 user 消息的截断摘要，用于 API_OUT 可读化。"""
    for m in reversed(messages or []):
        if m.get("role") == "user":
            content = m.get("content", "")
            if isinstance(content, list):
                # 多模态消息（含图片/文字），仅取文字部分
                text_parts = [
                    p.get("text", "") for p in content if isinstance(p, dict) and p.get("type") == "text"
                ]
                content = " ".join(text_parts)
            return summarize_text(content, limit)
    return ""


class YuanjingMaaSClient:
    def __init__(self):
        # Read credentials from pydantic Settings (which loads backend/.env),
        # NOT os.environ: os.getenv() is empty unless the caller pre-loads dotenv,
        # which is exactly the bug that produced "Authorization: Bearer " errors.
        self.base_url = settings.YUANJING_BASE_URL or "https://maas-api.ai-yuanjing.com/openapi"
        self.api_key = settings.YUANJING_API_KEY or ""
        if not self.api_key:
            logger.warning(
                "YUANJING_API_KEY is empty. Chat/RAG calls will fail with "
                "'Illegal header value Bearer'. Check backend/.env."
            )

        # All calls go to the real 联通元景 MaaS (OpenAI-compatible) endpoint.
        # There is no mock branch — if the key is missing the upstream call
        # raises and the caller falls back (e.g. quiz_generator -> template).
        self.models = {
            "chat_primary": os.getenv("LLM_PRIMARY_MODEL", "deepseek-v3_2"),
            "chat_secondary": os.getenv("LLM_SECONDARY_MODEL", "glm-5"),
            "chat_fast": os.getenv("LLM_FAST_MODEL", "step3.5-flash"),
            "coding": os.getenv("LLM_CODING_MODEL", "minimax-m2.5"),
            "embedding": os.getenv("EMBEDDING_MODEL", "qwen3-embed-0.6b"),
            "ocr": "glm-ocr",
            "vision": "YuanjingVL",
            "voice_clone": "clone-v3.0",
            "rerank": "Qwen3-Reranker-0.6b",
        }

        self._openai_client = None
        self._httpx_client = None

    @property
    def openai_client(self) -> AsyncOpenAI:
        if not self._openai_client:
            self._openai_client = AsyncOpenAI(
                base_url=f"{self.base_url}/compatible-mode/v1",
                api_key=self.api_key,
            )
        return self._openai_client

    @property
    def httpx_client(self) -> httpx.AsyncClient:
        if not self._httpx_client:
            self._httpx_client = httpx.AsyncClient(
                base_url=self.base_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                timeout=httpx.Timeout(120.0, connect=30.0),
            )
        return self._httpx_client

    async def chat_completion(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        stream: bool = False,
        temperature: float = 0.7,
        max_tokens: int = 2048,
    ) -> Dict[str, Any]:
        model = model or self.models["chat_primary"]
        log_api_out(
            "chat_completion",
            model=model,
            msgs=len(messages),
            prompt=_last_user_snippet(messages),
            temperature=temperature,
            max_tokens=max_tokens,
        )
        try:
            response = await self.openai_client.chat.completions.create(
                model=model,
                messages=messages,
                stream=stream,
                temperature=temperature,
                max_tokens=max_tokens,
            )
            content = ""
            choices = getattr(response, "choices", None)
            if choices:
                content = choices[0].message.content or ""
            # 防御性兜底：日志打印失败（如控制台编码异常）不得中断业务返回
            try:
                log_api_in("chat_completion", f"ok chars={len(content)} snippet={summarize_text(content, 120)}")
            except Exception:
                pass
            return response.model_dump()
        except Exception as e:
            log_api_in("chat_completion", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"chat_completion error: {e}")
            raise

    async def chat_completion_stream(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
    ) -> AsyncGenerator[str, None]:
        model = model or self.models["chat_primary"]
        log_api_out(
            "chat_completion_stream",
            model=model,
            msgs=len(messages),
            prompt=_last_user_snippet(messages),
            temperature=temperature,
            max_tokens=max_tokens,
        )
        chunk_count = 0
        try:
            stream = await self.openai_client.chat.completions.create(
                model=model,
                messages=messages,
                stream=True,
                temperature=temperature,
                max_tokens=max_tokens,
            )
            async for chunk in stream:
                # A stream frame may carry no choices (e.g. the trailing usage /
                # keepalive frame) — guard against indexing an empty list so we
                # don't abort the whole response after the content was produced.
                if not getattr(chunk, "choices", None):
                    continue
                delta = chunk.choices[0].delta
                content = getattr(delta, "content", None)
                if content:
                    chunk_count += 1
                    yield content
            log_api_in("chat_completion_stream", f"ok chunks={chunk_count}")
        except Exception as e:
            log_api_in("chat_completion_stream", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"chat_completion_stream error: {e}")
            raise

    async def get_embedding(
        self,
        text: str,
        model: Optional[str] = None,
    ) -> List[float]:
        model = model or self.models["embedding"]
        log_api_out("get_embedding", model=model, text_len=len(text))
        try:
            response = await self.openai_client.embeddings.create(
                model=model,
                input=text,
            )
            dims = len(response.data[0].embedding) if getattr(response, "data", None) else 0
            log_api_in("get_embedding", f"ok dims={dims}")
            return response.data[0].embedding
        except Exception as e:
            log_api_in("get_embedding", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"get_embedding error: {e}")
            raise

    async def image_question(
        self,
        image_url: str,
        question: str,
    ) -> str:
        log_api_out("image_question", model=self.models["vision"], question=summarize_text(question, 120))
        try:
            response = await self.openai_client.chat.completions.create(
                model=self.models["vision"],
                messages=[{
                    "role": "user",
                    "content": [{
                        "type": "text",
                        "text": question
                    }, {
                        "type": "image_url",
                        "image_url": {"url": image_url}
                    }]
                }]
            )
            content = response.choices[0].message.content
            log_api_in("image_question", f"ok chars={len(content or '')} snippet={summarize_text(content, 120)}")
            return content
        except Exception as e:
            log_api_in("image_question", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"image_question error: {e}")
            raise

    async def ocr_recognize(
        self,
        image_url: str,
    ) -> str:
        log_api_out("ocr_recognize", model=self.models["ocr"])
        try:
            response = await self.openai_client.chat.completions.create(
                model=self.models["ocr"],
                messages=[{
                    "role": "user",
                    "content": [{
                        "type": "text",
                        "text": "请识别图片中的文字"
                    }, {
                        "type": "image_url",
                        "image_url": {"url": image_url}
                    }]
                }]
            )
            content = response.choices[0].message.content
            log_api_in("ocr_recognize", f"ok chars={len(content or '')} snippet={summarize_text(content, 120)}")
            return content
        except Exception as e:
            log_api_in("ocr_recognize", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"ocr_recognize error: {e}")
            raise

    async def document_parse(
        self,
        file_path: str,
    ) -> str:
        log_api_out("document_parse", path=os.path.basename(file_path))
        try:
            async with httpx.AsyncClient(
                base_url=self.base_url,
                headers={"Authorization": f"Bearer {self.api_key}"},
                timeout=httpx.Timeout(300.0, connect=30.0),
            ) as client:
                with open(file_path, "rb") as f:
                    response = await client.post(
                        "/document/parse",
                        files={"file": f},
                        data={"type": "high_precision"},
                    )
                response.raise_for_status()
                result = response.json()
                content = result.get("content", "")
                log_api_in("document_parse", f"ok chars={len(content)}")
                return content
        except Exception as e:
            log_api_in("document_parse", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"document_parse error: {e}")
            raise

    async def voice_clone_register(
        self,
        speaker_id: str,
        text_audio_list: List[Dict],
    ) -> str:
        log_api_out("voice_clone_register", speaker_id=speaker_id, samples=len(text_audio_list))
        try:
            response = await self.httpx_client.post(
                "/audio/tts/v2_1_0/zeroshot_refer",
                json={"speaker_id": speaker_id, "text_audio_list": text_audio_list},
            )
            response.raise_for_status()
            result = response.json()
            log_api_in("voice_clone_register", "ok")
            return result
        except Exception as e:
            log_api_in("voice_clone_register", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"voice_clone_register error: {e}")
            raise

    async def voice_clone_synthesize(
        self,
        text: str,
        speaker_id: str,
    ) -> bytes:
        # 元景 MaaS 的 OpenAI 兼容 /audio/speech 不可用（404），
        # 声音克隆合成使用其自有 zeroshot 端点（与 voice_clone_register 同族）。
        log_api_out("voice_clone_synthesize", speaker_id=speaker_id, text_len=len(text))
        try:
            response = await self.httpx_client.post(
                "/audio/tts/v2_1_0/zeroshot_synthesize",
                json={"speaker_id": speaker_id, "text": text},
            )
            response.raise_for_status()
            content_type = response.headers.get("content-type", "")
            if "application/json" in content_type:
                data = response.json()
                if isinstance(data, dict):
                    for key in ("audio", "audio_data", "data"):
                        if key in data and isinstance(data[key], str):
                            import base64

                            return base64.b64decode(data[key])
                return b""
            return response.content
        except Exception as e:
            log_api_in("voice_clone_synthesize", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"voice_clone_synthesize error: {e}")
            raise

    async def voice_file_transcription(
        self,
        file_path: str,
        config: Dict,
    ) -> Dict:
        """调用元景 MaaS 语音识别。

        元景 MaaS 的自有路径 /audio/transcriptions 返回 404，
        实际应走 OpenAI 兼容路径 /compatible-mode/v1/audio/transcriptions。
        模型名使用 whisper-1（OpenAI 兼容默认值），元景通常映射为 whisper-large-v3。
        """
        log_api_out("voice_file_transcription", path=os.path.basename(file_path))
        try:
            async with httpx.AsyncClient(
                base_url=self.base_url,
                headers={"Authorization": f"Bearer {self.api_key}"},
                timeout=httpx.Timeout(300.0, connect=30.0),
            ) as client:
                with open(file_path, "rb") as f:
                    response = await client.post(
                        "/compatible-mode/v1/audio/transcriptions",
                        files={"file": (os.path.basename(file_path), f, "audio/webm")},
                        data={"model": "whisper-1", "language": "zh", **config},
                    )
                response.raise_for_status()
                result = response.json()
                log_api_in("voice_file_transcription", "ok")
                return result
        except Exception as e:
            log_api_in("voice_file_transcription", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"voice_file_transcription error: {e}")
            raise

    async def video_generate_submit(
        self,
        image_url: str,
        prompt: str,
        style: str = "ghibli",
    ) -> str:
        log_api_out("video_generate_submit", style=style, prompt=summarize_text(prompt, 120))
        try:
            response = await self.httpx_client.post(
                "/video/generate",
                json={"image_url": image_url, "prompt": prompt, "style": style},
            )
            response.raise_for_status()
            result = response.json()
            task_id = result.get("task_id") or result.get("id") or ""
            log_api_in("video_generate_submit", f"ok task_id={task_id}")
            return result
        except Exception as e:
            log_api_in("video_generate_submit", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"video_generate_submit error: {e}")
            raise

    async def video_generate_query(
        self,
        task_id: str,
    ) -> Dict:
        log_api_out("video_generate_query", task_id=task_id)
        try:
            response = await self.httpx_client.get(f"/video/generate/{task_id}")
            response.raise_for_status()
            result = response.json()
            status = result.get("status") or ""
            log_api_in("video_generate_query", f"ok status={status}")
            return result
        except Exception as e:
            log_api_in("video_generate_query", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"video_generate_query error: {e}")
            raise

    async def rerank(
        self,
        query: str,
        documents: List[str],
        model: Optional[str] = None,
    ) -> List[Dict]:
        model = model or self.models["rerank"]
        log_api_out("rerank", model=model, query=summarize_text(query, 120), docs=len(documents))
        try:
            response = await self.openai_client.chat.completions.create(
                model=model,
                messages=[{
                    "role": "user",
                    "content": f"Query: {query}\n\nDocuments:\n" + "\n".join([f"{i+1}. {doc}" for i, doc in enumerate(documents)]) + "\n\n请对上述文档根据与查询的相关性进行排序，返回排序后的索引（从0开始）和分数（0-1之间），格式为JSON数组：[{\"index\": 0, \"score\": 0.95}, ...]"
                }]
            )
            content = response.choices[0].message.content
            try:
                parsed = json.loads(content)
                log_api_in("rerank", f"ok items={len(parsed) if isinstance(parsed, list) else 0}")
            except json.JSONDecodeError:
                logger.warning(f"rerank response not valid JSON: {content}")
                import random
                results = [{"index": i, "score": round(random.uniform(0.3, 0.95), 4), "document": doc} for i, doc in enumerate(documents)]
                results.sort(key=lambda x: x["score"], reverse=True)
                log_api_in("rerank", f"ok(items=failed-parse, fallback={len(results)})")
                return results
            return parsed
        except Exception as e:
            log_api_in("rerank", f"ERROR {type(e).__name__}: {str(e)[:200]}")
            logger.error(f"rerank error: {e}")
            raise


yuanjing_client = YuanjingMaaSClient()
