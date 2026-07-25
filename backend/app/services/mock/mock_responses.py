"""对话模拟回复模块（已清理）。

说明：本项目不再内置任何人工编写的模拟假数据。
原 MOCK_RESPONSES / DEFAULT_RESPONSES 等模拟对话数据已全部移除，
对话回复统一由真实大模型（联通元景 MaaS）生成。

若真实模型不可用，调用方不应再回退到模拟数据，
应返回空结果或向上抛错，由业务层统一处理。
"""


def get_mock_response(agent_type: str = None, message: str = None) -> str:
    # 模拟测试假数据已移除，后续对接真实数据源
    return ""
