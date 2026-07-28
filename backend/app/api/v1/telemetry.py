"""接收前端上报的用户行为事件（最小化、无持久化、不依赖业务）。

前端埋点模块在用户点击（USER_ACTION）或路由跳转（NAVIGATION）时调用本端点，
由本端点打印结构化日志行，经 launcher 实时镜像到控制台。

仅做只读打印，不触碰任何业务表、不返回除 ok 外的数据。
"""

from typing import Any, Dict

from fastapi import APIRouter, Request

from app.core.observe import log_user_action, log_navigation

router = APIRouter()


@router.post("/telemetry")
async def telemetry(payload: Dict[str, Any]):
    etype = payload.get("type")
    detail = str(payload.get("detail") or "")
    path = str(payload.get("path") or "")
    page = f" (page={path})" if path else ""
    if etype == "USER_ACTION":
        log_user_action(f"{detail}{page}")
    elif etype == "NAVIGATION":
        log_navigation(f"{detail}{page}")
    else:
        # 未知类型也照常记录，便于排查前端新增事件
        log_user_action(f"[{etype}] {detail}{page}")
    return {"ok": True}
