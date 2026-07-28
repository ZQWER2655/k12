"""教学材料模型（赛题②多模态教学：视频 / Word / PPT / 文章 / 外链）。

支持后台上传（source=uploaded，url 指向 /uploads/...）或外部链接（source=external）。
按学段与学科分类，可关联知识点，供学生端浏览与按学段推荐。
"""
from sqlalchemy import Column, String, DateTime, Integer, Text, Index
from datetime import datetime

from app.db.database import Base


class TeachingMaterial(Base):
    __tablename__ = "teaching_materials"

    id = Column(String, primary_key=True, index=True)
    title = Column(String, nullable=False, index=True)
    description = Column(Text)
    # video / document / ppt / article / link
    material_type = Column(String, nullable=False, default="video", index=True)
    url = Column(String, nullable=False)
    thumbnail_url = Column(String)
    # primary_low / primary_high / middle_school / high_school
    grade_level = Column(String, nullable=False, index=True)
    subject_area = Column(String, nullable=False, default="人工智能", index=True)
    knowledge_point_id = Column(String, index=True)
    # uploaded / external / generated
    source = Column(String, nullable=False, default="external", index=True)
    duration = Column(Integer)  # 视频时长（分钟），可空
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("ix_teaching_materials_grade_type", grade_level, material_type),
    )
