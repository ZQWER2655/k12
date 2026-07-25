"""后台文件上传（格式 + 大小白名单）。

保存到 backend/uploads/ 下，返回可访问 URL（/uploads/...）。
用于绘本封面/插画、用户头像等图片、音频字段。
"""
import os
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from .deps import require_admin

router = APIRouter(prefix="/upload", tags=["admin-upload"], dependencies=[Depends(require_admin)])

# 白名单：扩展名 -> 分类
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
AUDIO_EXT = {".mp3", ".wav", ".m4a", ".ogg"}
# 赛题②多模态教学材料：Word / PPT / PDF 文档 与 视频
DOC_EXT = {".doc", ".docx", ".ppt", ".pptx", ".pdf", ".xls", ".xlsx"}
VIDEO_EXT = {".mp4", ".webm", ".mov", ".m4v"}
ALLOWED_EXT = IMAGE_EXT | AUDIO_EXT | DOC_EXT | VIDEO_EXT
# 分类大小上限（字节）
IMAGE_MAX = 5 * 1024 * 1024        # 5MB
AUDIO_MAX = 20 * 1024 * 1024       # 20MB
DOC_MAX = 30 * 1024 * 1024         # 30MB
VIDEO_MAX = 200 * 1024 * 1024      # 200MB


def _kind_and_limit(ext: str):
    if ext in IMAGE_EXT:
        return "image", IMAGE_MAX
    if ext in AUDIO_EXT:
        return "audio", AUDIO_MAX
    if ext in DOC_EXT:
        return "document", DOC_MAX
    if ext in VIDEO_EXT:
        return "video", VIDEO_MAX
    return "file", IMAGE_MAX

# uploads 目录：backend/uploads
_BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
UPLOAD_DIR = os.path.join(_BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("")
async def upload_file(file: UploadFile = File(...)):
    filename = file.filename or "file"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"不支持的文件格式：{ext}。允许：图片({', '.join(sorted(IMAGE_EXT))})、"
                f"音频({', '.join(sorted(AUDIO_EXT))})、文档({', '.join(sorted(DOC_EXT))})、"
                f"视频({', '.join(sorted(VIDEO_EXT))})"
            ),
        )

    kind, max_size = _kind_and_limit(ext)
    content = await file.read()
    if len(content) > max_size:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"文件过大，{kind} 类型最大允许 {max_size // (1024 * 1024)}MB",
        )

    subdir = datetime.utcnow().strftime("%Y%m")
    save_dir = os.path.join(UPLOAD_DIR, subdir)
    os.makedirs(save_dir, exist_ok=True)
    saved_name = f"{uuid.uuid4().hex}{ext}"
    with open(os.path.join(save_dir, saved_name), "wb") as f:
        f.write(content)

    url = f"/uploads/{subdir}/{saved_name}"
    return {
        "success": True,
        "url": url,
        "filename": filename,
        "size": len(content),
        "kind": kind,
    }
