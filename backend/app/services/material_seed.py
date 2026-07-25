"""教学材料种子数据（赛题②多模态教学）。

启动时若 teaching_materials 表为空，则写入一批覆盖 4 个学段、多种类型
（视频 / 文档 / PPT / 文章）的示例材料，保证学生端"教学资源"页开箱有内容。
外链使用公开可访问的科普/教学资源，可在后台随时替换或新增。
"""
import uuid

from app.db.database import SessionLocal
from app.models.teaching_material import TeachingMaterial

# (title, description, material_type, url, grade_level, subject_area, duration)
_SEED = [
    # 小学低年级
    ("认识人工智能：会思考的机器", "用动画带小朋友认识什么是人工智能，生活里的 AI 有哪些。",
     "video", "https://www.bilibili.com/video/BV1sK4y1x7Q6", "primary_low", "人工智能启蒙", 5),
    ("AI 小画家：图画故事", "图文并茂介绍 AI 如何画画，适合低年级亲子共读。",
     "article", "https://www.ai-startups.org/kids/", "primary_low", "人工智能启蒙", None),
    # 小学高年级
    ("Scratch 图形化编程入门", "从零开始用 Scratch 做第一个小游戏，理解顺序、循环与判断。",
     "video", "https://scratch.mit.edu/projects/editor/", "primary_high", "编程启蒙", 12),
    ("算法是什么？生活中的排序", "用排队、整理书包的例子讲清算法的含义。",
     "article", "https://www.khanacademy.org/computing/computer-science/algorithms", "primary_high", "算法思维", None),
    # 初中
    ("Python 基础语法速览", "变量、条件、循环、函数一网打尽，配套课件可下载。",
     "ppt", "https://docs.python.org/zh-cn/3/tutorial/", "middle_school", "Python编程", None),
    ("机器学习是怎么学会的", "用识别猫狗图片的例子直观理解监督学习。",
     "video", "https://www.youtube.com/watch?v=aircAruvnKk", "middle_school", "机器学习", 19),
    ("数据与特征：让计算机理解世界", "讲解数据清洗与特征的概念，含 Word 讲义。",
     "document", "https://scikit-learn.org/stable/tutorial/basic/tutorial.html", "middle_school", "数据科学", None),
    # 高中
    ("神经网络与深度学习导论", "从感知机到多层网络，理解前向传播与反向传播。",
     "video", "https://www.youtube.com/watch?v=IHZwWFHWa-w", "high_school", "深度学习", 21),
    ("线性回归与最小二乘法", "推导最小二乘法，配套 PPT 课件与例题。",
     "ppt", "https://www.coursera.org/learn/machine-learning", "high_school", "机器学习", None),
    ("项目式学习：搭建一个图像分类器", "手把手项目实战文档，含数据集与代码说明。",
     "document", "https://www.tensorflow.org/tutorials/images/classification", "high_school", "项目实践", None),
]


def seed_teaching_materials() -> int:
    """若表为空则写入示例数据，返回新增条数。"""
    db = SessionLocal()
    try:
        if db.query(TeachingMaterial).count() > 0:
            return 0
        count = 0
        for title, desc, mtype, url, grade, subject, duration in _SEED:
            db.add(TeachingMaterial(
                id=uuid.uuid4().hex,
                title=title,
                description=desc,
                material_type=mtype,
                url=url,
                grade_level=grade,
                subject_area=subject,
                source="external",
                duration=duration,
            ))
            count += 1
        db.commit()
        return count
    finally:
        db.close()
