"""管理后台 API 包。

在既有 JWT 鉴权体系之上，新增一个 /admin 命名空间，提供：
- 管理员登录与信息
- 各业务资源的通用 CRUD（分页 / 搜索 / 排序 / 增改删 / 详情）
- 文件上传（格式 + 大小白名单）
- 日志中心（服务端异常检索与清理）
- 概览统计

不改动任何既有业务接口。
"""
from fastapi import APIRouter

from app.api.v1.admin.auth import router as admin_auth_router
from app.api.v1.admin.resources import router as admin_resources_router
from app.api.v1.admin.logs import router as admin_logs_router
from app.api.v1.admin.upload import router as admin_upload_router
from app.api.v1.admin.dashboard import router as admin_dashboard_router

admin_router = APIRouter(prefix="/admin", tags=["admin"])

admin_router.include_router(admin_auth_router)
admin_router.include_router(admin_dashboard_router)
admin_router.include_router(admin_upload_router)
admin_router.include_router(admin_logs_router)
# 资源路由放最后，避免其动态 {resource} 抢占上面的具体路径
admin_router.include_router(admin_resources_router)
