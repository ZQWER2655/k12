"""语音相关模拟数据模块（已清理）。

说明：本项目不再内置任何人工编写的模拟假数据。
原 MOCK_VOICES / MOCK_SPEAKERS 及各类语音模拟函数已全部移除，
语音能力一律对接真实服务（联通元景 MaaS）。
"""


def get_mock_voice_list() -> list:
    # 模拟测试假数据已移除，后续对接真实数据源
    return []


def get_mock_speakers() -> list:
    # 模拟测试假数据已移除，后续对接真实数据源
    return []


def mock_voice_clone_register(speaker_id: str, text_audio_list: list) -> dict:
    # 模拟测试假数据已移除，后续对接真实数据源
    return {}


def mock_voice_synthesize(text: str, speaker_id: str) -> bytes:
    # 模拟测试假数据已移除，后续对接真实数据源
    return b""


def mock_voice_transcription(file_path: str, config: dict) -> dict:
    # 模拟测试假数据已移除，后续对接真实数据源
    return {}
