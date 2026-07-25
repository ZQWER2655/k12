from typing import Dict, List, Optional

GRADE_SUGGESTIONS: Dict[str, List[str]] = {
    "primary_low": [
        "AI能做什么？",
        "AI是怎么学习的？",
        "我们来玩个AI小游戏吧！",
        "机器人会说话吗？",
        "手机里的语音助手是AI吗？",
        "AI能画画吗？",
        "什么是机器学习？",
        "AI能帮我们学习吗？",
    ],
    "primary_high": [
        "什么是编程？",
        "Python是什么？",
        "我们来写一个小程序吧！",
        "AI是怎么工作的？",
        "什么是算法？",
        "电脑是怎么思考的？",
        "我们来做个猜数字游戏！",
        "什么是大数据？",
    ],
    "middle_school": [
        "什么是神经网络？",
        "机器学习和深度学习有什么区别？",
        "我们来实现一个简单的神经网络",
        "什么是监督学习？",
        "数据结构有哪些？",
        "算法的时间复杂度是什么？",
        "什么是梯度下降？",
        "AI的应用领域有哪些？",
    ],
    "high_school": [
        "什么是反向传播？",
        "Transformer架构的原理是什么？",
        "深度学习中的损失函数有哪些？",
        "什么是卷积神经网络？",
        "如何评估机器学习模型？",
        "AI伦理问题有哪些？",
        "什么是强化学习？",
        "推荐系统的原理是什么？",
    ],
}


def get_suggestions(grade_level: str, limit: int = 5) -> List[str]:
    suggestions = GRADE_SUGGESTIONS.get(grade_level, GRADE_SUGGESTIONS["middle_school"])
    return suggestions[:limit]


def get_random_suggestions(grade_level: str, count: int = 3) -> List[str]:
    import random
    suggestions = GRADE_SUGGESTIONS.get(grade_level, GRADE_SUGGESTIONS["middle_school"])
    return random.sample(suggestions, min(count, len(suggestions)))