"""向量嵌入模拟数据模块（已清理）。

说明：本项目不再内置任何人工编写的模拟假数据。
原 get_mock_embedding / get_mock_embeddings 等模拟向量数据已全部移除，
向量嵌入一律由真实嵌入模型（联通元景 MaaS）生成。
"""


def get_mock_embedding(text: str, dim: int = 1024) -> list:
    # 模拟测试假数据已移除，后续对接真实数据源
    return []


def get_mock_embeddings(texts: list, dim: int = 1024) -> list:
    # 模拟测试假数据已移除，后续对接真实数据源
    return []
