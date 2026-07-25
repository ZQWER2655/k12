"""游戏化模块 Pydantic Schema。

``type`` / ``reward`` / ``progress`` / ``total`` / ``done`` 均为路由计算后显式
构造，不直接对应 ORM 列，故路由用 ``TaskResponse(**kwargs)`` 方式构建。
"""

from pydantic import BaseModel, Field


class TaskResponse(BaseModel):
    id: int
    code: str
    title: str
    desc: str
    type: str  # daily | weekly
    reward: dict  # {"stars": int, "score": int}
    progress: int
    total: int
    done: bool

    class Config:
        from_attributes = True


class ShopItemResponse(BaseModel):
    id: int
    code: str
    name: str
    desc: str
    cost: int
    category: str
    icon_key: str

    class Config:
        from_attributes = True


class RedeemResponse(BaseModel):
    ok: bool
    message: str
    remaining: int  # 剩余可花费积分


class CompleteTaskResponse(BaseModel):
    ok: bool
    done: bool
    progress: int
    total: int
    awarded_score: int
