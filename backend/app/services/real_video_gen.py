"""
真·AI视频生成服务 - 双Provider：阿里云通义万相 + 火山Seedance
Demo阶段默认不启用。设置 WANX_ENABLED=true 或 SEEDANCE_ENABLED=true 启用。
"""
import os
import uuid
import httpx
from enum import Enum
from pydantic import BaseModel
from typing import Optional
from app.services.providers import DASHSCOPE_API_KEY, ARK_API_KEY


class VideoGenMode(str, Enum):
    LOCAL_FFMPEG = "local_ffmpeg"
    CLOUD_AI = "cloud_ai"


class VideoGenRequest(BaseModel):
    image_uri: str
    prompt: str = ""
    duration: int = 5


class VideoGenResponse(BaseModel):
    task_id: str
    status: str
    video_url: Optional[str] = None
    estimated_cost: float = 0


# 配置
WANX_ENABLED = os.getenv("WANX_ENABLED", "false").lower() == "true"
SEEDANCE_ENABLED = os.getenv("SEEDANCE_ENABLED", "false").lower() == "true"

WANX_API_URL = "https://dashscope.aliyuncs.com/api/v1/services/aigc/video-generation/video-synthesis"
ARK_VIDEO_URL = "https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks"


def is_any_cloud_available() -> bool:
    return (bool(DASHSCOPE_API_KEY) and WANX_ENABLED) or \
           (bool(ARK_API_KEY) and SEEDANCE_ENABLED)


def get_video_mode(scene_type: str, is_vip: bool = False) -> VideoGenMode:
    if is_any_cloud_available() and is_vip:
        return VideoGenMode.CLOUD_AI
    return VideoGenMode.LOCAL_FFMPEG


async def create_video(request: VideoGenRequest) -> VideoGenResponse:
    """
    创建AI视频任务 — 阿里云万相优先 → 火山Seedance备用
    两者都是异步提交+轮询模式
    """
    # 1. 阿里云通义万相
    if DASHSCOPE_API_KEY and WANX_ENABLED:
        try:
            return await _submit_wanx_task(request)
        except Exception as e:
            print(f"[Wanx] failed: {e}")

    # 2. 火山Seedance
    if ARK_API_KEY and SEEDANCE_ENABLED:
        try:
            return await _submit_seedance_task(request)
        except Exception as e:
            print(f"[Seedance] failed: {e}")

    # 3. 不可用
    return VideoGenResponse(task_id="", status="failed", estimated_cost=0)


async def query_video_task(task_id: str) -> VideoGenResponse:
    """查询视频任务状态，根据task_id前缀路由到对应Provider"""
    if task_id.startswith("wanx_"):
        return await _poll_wanx_task(task_id)
    elif task_id.startswith("seedance_"):
        return await _poll_seedance_task(task_id)
    return VideoGenResponse(task_id=task_id, status="failed")


# ====== 通义万相实现 ======

async def _submit_wanx_task(request: VideoGenRequest) -> VideoGenResponse:
    """提交通义万相视频生成任务"""
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            WANX_API_URL,
            json={
                "model": "wanx-v1",
                "input": {"image_url": request.image_uri},
                "parameters": {
                    "prompt": request.prompt or "美食展示视频，运镜流畅，食欲满满",
                    "duration": request.duration,
                },
            },
            headers={
                "Authorization": f"Bearer {DASHSCOPE_API_KEY}",
                "Content-Type": "application/json",
            },
        )
        response.raise_for_status()
        data = response.json()
        task_id = data.get("output", {}).get("task_id", f"wanx_{uuid.uuid4().hex[:12]}")

    return VideoGenResponse(task_id=task_id, status="pending", estimated_cost=2.0)


async def _poll_wanx_task(task_id: str) -> VideoGenResponse:
    """查询通义万相任务状态"""
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(
            f"{WANX_API_URL}/{task_id}",
            headers={"Authorization": f"Bearer {DASHSCOPE_API_KEY}"},
        )
        response.raise_for_status()
        data = response.json()
        status = data.get("output", {}).get("status", "failed")
        video_url = data.get("output", {}).get("video_url")

    return VideoGenResponse(
        task_id=task_id,
        status=status,
        video_url=video_url,
        estimated_cost=2.0,
    )


# ====== 火山Seedance实现 ======

async def _submit_seedance_task(request: VideoGenRequest) -> VideoGenResponse:
    """提交火山Seedance图生视频任务"""
    task_id = f"seedance_{uuid.uuid4().hex[:12]}"

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            ARK_VIDEO_URL,
            json={
                "model": "doubao-seedance-2-0-260128",
                "content": [
                    {"type": "text", "text": request.prompt or "美食展示视频，运镜流畅，食欲满满"},
                    {"type": "image_url", "image_url": {"url": request.image_uri}},
                ],
                "resolution": "720p",
                "ratio": "9:16",
                "duration": request.duration,
                "watermark": False,
            },
            headers={
                "Authorization": f"Bearer {ARK_API_KEY}",
                "Content-Type": "application/json",
            },
        )
        response.raise_for_status()
        data = response.json()
        task_id = data.get("id", task_id)

    return VideoGenResponse(task_id=task_id, status="pending", estimated_cost=0.15)


async def _poll_seedance_task(task_id: str) -> VideoGenResponse:
    """查询火山Seedance任务状态"""
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(
            f"{ARK_VIDEO_URL}/{task_id}",
            headers={"Authorization": f"Bearer {ARK_API_KEY}"},
        )
        response.raise_for_status()
        data = response.json()
        status = data.get("status", "failed")
        video_url = data.get("video_url")

    return VideoGenResponse(
        task_id=task_id,
        status=status,
        video_url=video_url,
        estimated_cost=0.15,
    )
