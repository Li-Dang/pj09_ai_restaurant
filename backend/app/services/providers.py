"""
AI Provider配置中心 + OpenAI兼容Chat API共享工具

支持双Provider：阿里云百炼 + 火山引擎
"""
import os
import httpx
from dataclasses import dataclass

# ====== API Keys（统一入口）======
DASHSCOPE_API_KEY = os.getenv("DASHSCOPE_API_KEY", "")
ARK_API_KEY = os.getenv("ARK_API_KEY", "")
MEDIAKIT_API_KEY = os.getenv("MEDIAKIT_API_KEY", "")

# ====== Provider端点 ======
DASHSCOPE_CHAT_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"
ARK_CHAT_URL = "https://ark.cn-beijing.volces.com/api/v3/chat/completions"

# ====== ChatProvider ======
@dataclass
class ChatProvider:
    """OpenAI兼容Chat Provider配置"""
    name: str
    api_key: str
    endpoint: str
    model: str
    timeout: float = 60.0


async def openai_chat(
    provider: ChatProvider,
    messages: list,
    max_tokens: int = 800,
    temperature: float = 0.8,
) -> str:
    """
    调用任意OpenAI兼容的Chat Completion API。
    返回第一个choice的文本内容。
    VLM和Copywriter都通过此函数调用两个Provider。
    """
    async with httpx.AsyncClient(timeout=provider.timeout) as client:
        response = await client.post(
            provider.endpoint,
            json={
                "model": provider.model,
                "messages": messages,
                "max_tokens": max_tokens,
                "temperature": temperature,
            },
            headers={
                "Authorization": f"Bearer {provider.api_key}",
                "Content-Type": "application/json",
            },
        )
        response.raise_for_status()
        return response.json()["choices"][0]["message"]["content"]
