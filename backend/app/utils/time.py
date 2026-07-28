"""时间工具：统一对外展示时区。

后端写库时间目前统一使用 ``datetime.utcnow()``（UTC，naive）。
直接把该 naive 时间交给前端、当本地时间渲染会早 8 小时。

本模块只在「序列化返回给前端」时统一处理时区，存储层与 jwt / 连续天数等
业务日期边界逻辑保持不变，避免引入风险。

用法：
    from app.utils.time import utc_iso, beijing_str
    # 走 new Date() 渲染的字段：返回带 +00:00 的 UTC ISO，前端自动按本地时区显示
    return {"created_at": utc_iso(record.created_at)}
    # 直接展示（不走 new Date）的字段：返回北京时间字符串
    return {"created_at": beijing_str(item.created_at, "%Y-%m-%d %H:%M")}
"""
from datetime import datetime, timedelta, timezone

BEIJING_OFFSET = timedelta(hours=8)


def to_beijing(dt: datetime | None) -> datetime | None:
    """把（naive 的）UTC 时间加上 8 小时，得到北京时间的 naive datetime。"""
    if dt is None:
        return None
    return dt + BEIJING_OFFSET


def utc_iso(dt: datetime | None) -> str | None:
    """返回带时区（+00:00）的 UTC ISO 字符串。

    前端用 ``new Date(...)`` 解析时会按浏览器本地时区显示，
    在中国即自动转成北京时间，无需前端改动。
    """
    if dt is None:
        return None
    return dt.replace(tzinfo=timezone.utc).isoformat()


def beijing_str(dt: datetime | None, fmt: str = "%Y-%m-%d %H:%M:%S") -> str:
    """返回北京时间格式化字符串，用于直接展示（不走 new Date 的场景）。"""
    b = to_beijing(dt)
    return b.strftime(fmt) if b else ""
