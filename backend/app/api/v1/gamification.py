"""游戏化模块路由：任务列表 / 商城列表 / 完成任务 / 兑换。

- 任务进度存于 ``UserTaskProgress``，按当前登录用户返回 progress / done。
- 兑换以 ``User.total_score`` 作为可花费积分（项目里用户积分的统一账户）；
  兑换成功扣减并记录 ``UserPurchase``。
- 完成任务进度满额后把 ``reward_score`` 加到 ``User.total_score``。
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from datetime import date

from app.db.database import get_db
from app.models.user import User
from app.models.gamification import Task, ShopItem, UserTaskProgress, UserPurchase
from app.schemas.gamification import (
    TaskResponse,
    ShopItemResponse,
    RedeemResponse,
    CompleteTaskResponse,
)
from app.api.v1.auth import get_current_user

router = APIRouter(prefix="/gamification", tags=["gamification"])


@router.get("/tasks", response_model=List[TaskResponse])
async def list_tasks(
    type: str = Query("daily", pattern="^(daily|weekly)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tasks = (
        db.query(Task)
        .filter(Task.is_active == True, Task.task_type == type)
        .order_by(Task.sort_order)
        .all()
    )
    result: List[TaskResponse] = []
    for t in tasks:
        prog = (
            db.query(UserTaskProgress)
            .filter(
                UserTaskProgress.user_id == current_user.id,
                UserTaskProgress.task_id == t.id,
            )
            .first()
        )
        result.append(
            TaskResponse(
                id=t.id,
                code=t.code,
                title=t.title,
                desc=t.desc,
                type=t.task_type,
                reward={"stars": t.reward_stars, "score": t.reward_score},
                progress=prog.current_count if prog else 0,
                total=t.target_count,
                done=prog.completed if prog else False,
            )
        )
    return result


@router.get("/shop", response_model=List[ShopItemResponse])
async def list_shop(db: Session = Depends(get_db)):
    items = (
        db.query(ShopItem).filter(ShopItem.is_active == True).order_by(ShopItem.sort_order).all()
    )
    return [
        ShopItemResponse(
            id=i.id,
            code=i.code,
            name=i.name,
            desc=i.desc,
            cost=i.cost,
            category=i.category,
            icon_key=i.icon_key,
        )
        for i in items
    ]


@router.post("/tasks/{task_code}/complete", response_model=CompleteTaskResponse)
async def complete_task(
    task_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = (
        db.query(Task).filter(Task.code == task_code, Task.is_active == True).first()
    )
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    prog = (
        db.query(UserTaskProgress)
        .filter(
            UserTaskProgress.user_id == current_user.id,
            UserTaskProgress.task_id == task.id,
        )
        .first()
    )
    if not prog:
        prog = UserTaskProgress(
            user_id=current_user.id, task_id=task.id, period=task.task_type
        )
        db.add(prog)
        db.flush()

    if prog.completed:
        return CompleteTaskResponse(
            ok=True,
            done=True,
            progress=prog.current_count,
            total=task.target_count,
            awarded_score=0,
        )

    prog.current_count += 1
    awarded = 0
    if prog.current_count >= task.target_count:
        prog.completed = True
        prog.last_completed_date = date.today().isoformat()
        current_user.total_score = (current_user.total_score or 0) + task.reward_score
        awarded = task.reward_score
    db.commit()
    return CompleteTaskResponse(
        ok=True,
        done=prog.completed,
        progress=prog.current_count,
        total=task.target_count,
        awarded_score=awarded,
    )


@router.post("/shop/{item_code}/redeem", response_model=RedeemResponse)
async def redeem(
    item_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = (
        db.query(ShopItem)
        .filter(ShopItem.code == item_code, ShopItem.is_active == True)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    balance = current_user.total_score or 0
    if balance < item.cost:
        return RedeemResponse(ok=False, message="积分不足", remaining=balance)

    current_user.total_score = balance - item.cost
    db.add(UserPurchase(user_id=current_user.id, item_id=item.id))
    db.commit()
    return RedeemResponse(ok=True, message="兑换成功", remaining=current_user.total_score)
