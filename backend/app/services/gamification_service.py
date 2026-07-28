"""游戏化任务进度推进与周期重置服务。

设计要点（对应修复提示词 fix-task-center-prompt.md）：
- ``advance_task_progress``：在用户真实完成某类活动（chat/coding/quiz/learning/video）
  后调用，**仅推进** ``UserTaskProgress.current_count``（封顶 target_count），不发奖。
  发奖统一在 ``gamification.complete_task``（用户在前端点「领取奖励」）进行，避免重复发放。
- ``reset_if_due`` / ``accrue_weekly_active``：在 ``get_tasks`` 中做"惰性重置"，
  跨日（daily）/ 跨周（weekly，以周一为界）自动清零进度，无需定时任务。
- 周任务 w1（无 action_type 的"本周学习 N 天"）按天活跃累加，每天至多 +1。
"""
from datetime import date, datetime, timedelta

from sqlalchemy.orm import Session

from app.models.user import User
from app.models.gamification import Task, UserTaskProgress
from app.models.quiz import UserProgress


def _now() -> datetime:
    # 与 complete_task 中 date.today() 保持一致，使用本地时间
    return datetime.now()


def _this_monday(d: date) -> date:
    return d - timedelta(days=d.weekday())


def advance_task_progress(
    db: Session, user_id: int, action_type: str, delta: int = 1
) -> None:
    """按 action_type 推进对应用户任务的进度（仅进度，不发奖）。

    已完成的任务不再累加，避免计数虚高；进度封顶 target_count。
    """
    tasks = (
        db.query(Task)
        .filter(Task.is_active == True, Task.action_type == action_type)
        .all()
    )
    if not tasks:
        return
    for task in tasks:
        prog = (
            db.query(UserTaskProgress)
            .filter_by(user_id=user_id, task_id=task.id)
            .first()
        )
        if prog is None:
            prog = UserTaskProgress(
                user_id=user_id, task_id=task.id, period=task.task_type
            )
            db.add(prog)
            db.flush()
        if prog.completed:
            continue
        prog.current_count = min(prog.current_count + delta, task.target_count)
        db.commit()


def reset_if_due(prog: UserTaskProgress, task: Task) -> bool:
    """惰性重置：跨周期边界清零进度。返回 True 表示已重置。

    注意：以 ``task.task_type``（模型真实字段，非提示词假设的 ``cycle``）判断周期。
    """
    if prog is None:
        return False
    now = _now()
    last = prog.last_reset_at
    if task.task_type == "daily":
        reset = (last is None) or (last.date() < now.date())
    else:  # weekly：以周一为界
        if last is None:
            reset = True
        else:
            reset = last.date() < _this_monday(now.date())
    if reset:
        prog.current_count = 0
        prog.completed = False
        prog.last_reset_at = now
        return True
    return False


def accrue_weekly_active(db: Session, prog: UserTaskProgress, task: Task) -> None:
    """周任务 w1 类（无 action_type 的"本周学习 N 天"）：按天活跃累加，每天至多 +1。

    不做发奖、不设 completed——进度满后由用户在前端点「领取奖励」统一发奖。
    """
    if task.action_type:  # 仅处理无 action_type 的活跃型任务
        return
    today = date.today().isoformat()
    if prog.last_completed_date == today:
        return
    if prog.current_count >= task.target_count:
        return
    prog.current_count = min(prog.current_count + 1, task.target_count)
    prog.last_completed_date = today
