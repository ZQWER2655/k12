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
from app.models.quiz import UserProgress
from app.services.gamification_service import reset_if_due, accrue_weekly_active
from app.core.time_utils import weekly_boundary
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
        if prog is not None:
            reset_if_due(prog, t)
            accrue_weekly_active(db, prog, t)
        result.append(
            TaskResponse(
                id=t.id,
                code=t.code,
                title=t.title,
                desc=t.desc,
                type=t.task_type,
                reward={"stars": t.reward_stars or 0, "score": t.reward_score or 0},
                progress=prog.current_count if prog else 0,
                total=t.target_count,
                # 进度已满即视为任务达成（done），奖励是否领取由 claimed 表示
                done=(prog.current_count if prog else 0) >= t.target_count,
                claimed=prog.completed if prog else False,
                action_type=t.action_type or "",
            )
        )
    db.commit()
    return result


@router.get("/shop", response_model=List[ShopItemResponse])
async def list_shop(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items = (
        db.query(ShopItem).filter(ShopItem.is_active == True).order_by(ShopItem.sort_order).all()
    )
    redeemed_ids = {
        p.item_id
        for p in db.query(UserPurchase)
        .filter(UserPurchase.user_id == current_user.id)
        .all()
    }
    return [
        ShopItemResponse(
            id=i.id,
            code=i.code,
            name=i.name,
            desc=i.desc,
            cost=i.cost,
            category=i.category,
            icon_key=i.icon_key,
            user_has_redeemed=i.id in redeemed_ids,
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

    # 进度由各项活动本身推进（advance_task_progress 调用点已覆盖 chat/coding/quiz/animation/learn）；
    # 此处领取仅在校验进度已满后发放奖励，不再自增 current_count（修复“点领取只+1、永远凑不满”的 bug）
    if prog.current_count < task.target_count:
        return CompleteTaskResponse(
            ok=False,
            done=False,
            progress=prog.current_count,
            total=task.target_count,
            awarded_score=0,
        )
    prog.completed = True
    prog.last_completed_date = date.today().isoformat()
    # [奖励统一] 积分（统一账户 User.total_score）发放
    current_user.total_score = (current_user.total_score or 0) + task.reward_score
    # [每周积分榜修复] 跨周先归零本周赚取积分，再累加（兑换不影响 weekly_score）
    _b = weekly_boundary()
    if current_user.weekly_reset_at is None or current_user.weekly_reset_at < _b:
        current_user.weekly_score = 0
        current_user.weekly_reset_at = _b
    current_user.weekly_score = (current_user.weekly_score or 0) + task.reward_score
    awarded = task.reward_score
    # [奖励统一] 星星发放：非测验类任务在此累加，避免与 quiz.py 重复发星
    if task.reward_stars and task.reward_stars > 0:
        star_prog = db.query(UserProgress).filter_by(user_id=current_user.id).first()
        if star_prog is None:
            star_prog = UserProgress(user_id=current_user.id)
            db.add(star_prog)
            db.flush()
        star_prog.total_stars = (star_prog.total_stars or 0) + task.reward_stars
        awarded_stars = task.reward_stars
    db.commit()
    return CompleteTaskResponse(
        ok=True,
        done=prog.completed,
        progress=prog.current_count,
        total=task.target_count,
        awarded_score=awarded,
        awarded_stars=awarded_stars,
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

    # 一次性奖励：已兑换则拒绝重复兑换，不扣积分、不写记录
    if not item.is_consumable:
        existing = (
            db.query(UserPurchase)
            .filter(UserPurchase.user_id == current_user.id, UserPurchase.item_id == item.id)
            .first()
        )
        if existing:
            return RedeemResponse(
                ok=False,
                message="该奖励只能兑换一次，您已兑换",
                remaining=current_user.total_score or 0,
            )

    balance = current_user.total_score or 0
    if balance < item.cost:
        return RedeemResponse(ok=False, message="积分不足", remaining=balance)

    current_user.total_score = balance - item.cost
    db.add(UserPurchase(user_id=current_user.id, item_id=item.id))
    db.commit()
    return RedeemResponse(ok=True, message="兑换成功", remaining=current_user.total_score)
