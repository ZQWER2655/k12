"""最小化的结构化可观测日志工具。

所有函数直接 print 到 stdout（flush=True），由 launcher.py 实时镜像到控制台，
同时可按需 tee 到日志文件。不引入任何新依赖，仅使用标准库。

格式统一为：
    [时间] [类型] 详情
类型：BACKEND_REQ / BACKEND_RESP / API_OUT / API_IN / USER_ACTION /
      NAVIGATION / ERROR

敏感字段（password/token/secret/key/authorization/cookie 等）一律掩码，
AI 消息内容仅保留截断摘要，避免泄露完整 PII。
"""

from datetime import datetime
from typing import Any, Dict

# 需掩码的字段（不区分大小写，子串匹配）
_SENSITIVE_KEYWORDS = (
    "password",
    "token",
    "secret",
    "authorization",
    "apikey",
    "api_key",
    "cookie",
    "credential",
)


def _ts() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def observe(tag: str, detail: str) -> None:
    """输出一行统一格式的可观测日志（实时刷新）。"""
    print(f"[{_ts()}] [{tag}] {detail}", flush=True)


def mask_value(key: Any, value: Any) -> Any:
    """命中敏感关键词的字段值替换为 ***。"""
    if isinstance(key, str) and any(k in key.lower() for k in _SENSITIVE_KEYWORDS):
        return "***"
    return value


def mask_query(query_string: str) -> str:
    """对 URL query 字符串做敏感字段掩码。"""
    if not query_string:
        return ""
    parts = []
    for pair in query_string.split("&"):
        if "=" in pair:
            k, v = pair.split("=", 1)
        else:
            k, v = pair, ""
        parts.append(f"{k}={mask_value(k, v)}")
    return "&".join(parts)


def summarize_text(text: Any, limit: int = 120) -> str:
    """把文本截断为摘要，超长追加 [..]。"""
    s = "" if text is None else str(text)
    s = " ".join(s.split())
    return s[:limit] + ("[..]" if len(s) > limit else "")


def log_backend_req(method: str, path: str, query: str = "") -> None:
    q = mask_query(query)
    detail = f"{method} {path}" + (f"?{q}" if q else "")
    observe("BACKEND_REQ", detail)


def log_backend_resp(status: int, path: str, summary: str = "") -> None:
    detail = f"{status} {path}" + (f" ({summary})" if summary else "")
    observe("BACKEND_RESP", detail)


def log_api_out(label: str, **fields: Any) -> None:
    items = " ".join(f"{k}={mask_value(k, v)}" for k, v in fields.items())
    observe("API_OUT", f"{label} {items}".strip())


def log_api_in(label: str, summary: str) -> None:
    observe("API_IN", f"{label} {summary}")


def log_user_action(detail: str) -> None:
    observe("USER_ACTION", detail)


def log_navigation(detail: str) -> None:
    observe("NAVIGATION", detail)


def log_error(summary: str) -> None:
    observe("ERROR", summary)


def dump_fields(**fields: Any) -> Dict[str, Any]:
    """构造已掩码的字段字典（便于组合日志）。"""
    return {k: mask_value(k, v) for k, v in fields.items()}
