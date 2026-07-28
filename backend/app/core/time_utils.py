from datetime import datetime, timedelta


def weekly_boundary(now: datetime | None = None) -> datetime:
    """返回当前周（周一为起点）的 00:00 本地时间，用于每周积分重置判断。"""
    now = now or datetime.now()
    monday = now - timedelta(days=now.weekday())
    return monday.replace(hour=0, minute=0, second=0, microsecond=0)
