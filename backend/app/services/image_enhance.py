"""
图片优化服务 - 双Provider：阿里云百炼 + 火山AI MediaKit
"""
import base64
import httpx
from typing import List
from app.models.schemas import EnhancedImage
from app.services.providers import DASHSCOPE_API_KEY, MEDIAKIT_API_KEY

DASHSCOPE_ENHANCE_URL = "https://dashscope.aliyuncs.com/api/v1/services/aigc/image-enhancement/generation"
MEDIAKIT_ENHANCE_URL = "https://mediakit.cn-beijing.volces.com/api/v1/tools-sync/enhance-image"


async def enhance_images(images: list) -> List[EnhancedImage]:
    """批量优化图片 — 阿里云优先 → 火山MediaKit备用 → 原图降级"""
    results = []

    for img in images:
        # 1. 阿里云百炼
        if DASHSCOPE_API_KEY:
            try:
                results.append(await _call_dashscope_enhance(img))
                continue
            except Exception as e:
                print(f"[Alibaba-Enhance] failed: {e}")

        # 2. 火山AI MediaKit
        if MEDIAKIT_API_KEY:
            try:
                results.append(await _call_mediakit_enhance(img))
                continue
            except Exception as e:
                print(f"[MediaKit-Enhance] failed: {e}")

        # 3. 降级：使用原图
        results.append(
            EnhancedImage(
                original_uri=img.uri,
                enhanced_uri=img.uri,
                thumbnail_uri=img.uri,
            )
        )

    return results


async def _call_dashscope_enhance(img) -> EnhancedImage:
    """阿里云DashScope图像增强"""
    async with httpx.AsyncClient(timeout=30.0) as client:
        if img.uri.startswith("http"):
            image_data = img.uri
            input_type = "url"
        else:
            try:
                with open(img.uri, "rb") as f:
                    image_data = base64.b64encode(f.read()).decode("utf-8")
                input_type = "base64"
            except Exception:
                return EnhancedImage(
                    original_uri=img.uri,
                    enhanced_uri=img.uri,
                    thumbnail_uri=img.uri,
                )

        response = await client.post(
            DASHSCOPE_ENHANCE_URL,
            json={
                "model": "image-enhancement-v1",
                "input": {input_type: image_data},
                "parameters": {"enhancement_type": "auto"},
            },
            headers={
                "Authorization": f"Bearer {DASHSCOPE_API_KEY}",
                "Content-Type": "application/json",
            },
        )
        response.raise_for_status()
        data = response.json()

        enhanced_uri = data.get("output", {}).get("url", img.uri)

    return EnhancedImage(
        original_uri=img.uri,
        enhanced_uri=enhanced_uri,
        thumbnail_uri=img.uri,
    )


async def _call_mediakit_enhance(img) -> EnhancedImage:
    """火山AI MediaKit图像增强（max版本，生成式AI画质优化）"""
    async with httpx.AsyncClient(timeout=30.0) as client:
        # MediaKit支持URL或base64图片输入
        if img.uri.startswith("http"):
            payload = {
                "image_url": img.uri,
                "tool_version": "max",
                "multiple": 2,
            }
        else:
            try:
                with open(img.uri, "rb") as f:
                    image_data = base64.b64encode(f.read()).decode("utf-8")
                payload = {
                    "image_base64": image_data,
                    "tool_version": "max",
                    "multiple": 2,
                }
            except Exception:
                return EnhancedImage(
                    original_uri=img.uri,
                    enhanced_uri=img.uri,
                    thumbnail_uri=img.uri,
                )

        response = await client.post(
            MEDIAKIT_ENHANCE_URL,
            json=payload,
            headers={
                "Authorization": f"Bearer {MEDIAKIT_API_KEY}",
                "Content-Type": "application/json",
            },
        )
        response.raise_for_status()
        data = response.json()

        # MediaKit响应格式
        enhanced_uri = data.get("data", {}).get("enhanced_image_url", img.uri)

    return EnhancedImage(
        original_uri=img.uri,
        enhanced_uri=enhanced_uri,
        thumbnail_uri=img.uri,
    )
