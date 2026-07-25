"""后台日志中心数据模型。

记录服务端未捕获异常（由全局异常中间件写入），供管理后台「日志中心」检索、
排查与清理。仅新增一张表，不改动任何既有业务表结构。
"""
from datetime import datetime

from sqlalchemy import Column, DateTime, Integer, String, Text

from app.db.database import Base


class AdminErrorLog(Base):
    __tablename__ = "admin_error_logs"

    id = Column(Integer, primary_key=True, index=True)
    # 触发时间
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    # 触发用户（若可解析），否则为空
    user_id = Column(Integer, nullable=True, index=True)
    username = Column(String(128), nullable=True)
    # 请求方法与路径
    method = Column(String(16), nullable=True)
    path = Column(String(512), nullable=True, index=True)
    # HTTP 状态码
    status_code = Column(Integer, nullable=True, index=True)
    # 异常类型
    error_type = Column(String(255), nullable=True, index=True)
    # 摘要（异常简述）
    summary = Column(Text, nullable=True)
    # 完整堆栈
    traceback = Column(Text, nullable=True)
