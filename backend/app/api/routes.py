"""
API路由定义 - 全部AI服务支持双Provider（阿里云百炼 + 火山引擎）
"""
import os
import uuid
import tempfile
from typing import List

from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse

from app.models.schemas import (
    GenerateRequest,
    GenerateResponse,
    HealthResponse,
)
from app.agent.graph import run_agent
from app.services.real_video_gen import (
    create_video,
    query_video_task,
    is_any_cloud_available,
    VideoGenRequest,
)
from app.services.providers import DASHSCOPE_API_KEY, ARK_API_KEY, MEDIAKIT_API_KEY

router = APIRouter()

UPLOAD_DIR = os.path.join(tempfile.gettempdir(), "shopkeeper_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


def _provider_status(key_a: str, key_b: str) -> str:
    """返回Provider状态字符串"""
    a_ok = bool(key_a)
    b_ok = bool(key_b)
    if a_ok and b_ok:
        return "dual (Alibaba + Volcano)"
    elif a_ok:
        return "Alibaba only"
    elif b_ok:
        return "Volcano only"
    return "fallback (local template)"


@router.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="ok",
        version="1.0.0-demo",
        services={
            "vlm": _provider_status(DASHSCOPE_API_KEY, ARK_API_KEY),
            "copywriter": _provider_status(DASHSCOPE_API_KEY, ARK_API_KEY),
            "image_enhance": _provider_status(DASHSCOPE_API_KEY, MEDIAKIT_API_KEY),
            "video": f"cloud={'available' if is_any_cloud_available() else 'unavailable'}, default=local-ffmpeg",
        },
    )


@router.post("/api/generate", response_model=GenerateResponse)
async def generate_content(request: GenerateRequest):
    """
    核心接口：上传图片和场景，返回AI生成的营销内容和优化后的图片
    工作流：VLM分析 → 文案生成 → 图片优化 → 返回结果
    降级链：阿里云 → 火山引擎 → 本地模板
    """
    if not request.images:
        raise HTTPException(status_code=400, detail="至少需要1张图片")
    if len(request.images) > 9:
        raise HTTPException(status_code=400, detail="最多支持9张图片")

    try:
        result = await run_agent(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成失败: {str(e)}")


@router.post("/api/upload")
async def upload_images(files: List[UploadFile] = File(...)):
    """图片上传接口"""
    if len(files) > 9:
        raise HTTPException(status_code=400, detail="最多上传9张图片")

    urls = []
    for file in files:
        ext = os.path.splitext(file.filename or "image.jpg")[1]
        filename = f"{uuid.uuid4()}{ext}"
        filepath = os.path.join(UPLOAD_DIR, filename)

        content = await file.read()
        with open(filepath, "wb") as f:
            f.write(content)

        urls.append(f"file://{filepath}")

    return {"urls": urls, "count": len(urls)}


@router.get("/api/scenes")
async def get_scenes():
    """获取营销场景列表"""
    return {
        "scenes": [
            {"key": "new_product", "label": "新品上市", "icon": "🆕", "description": "新品菜品推广"},
            {"key": "promotion", "label": "限时促销", "icon": "🔥", "description": "促销活动推广"},
            {"key": "holiday", "label": "节日营销", "icon": "🎉", "description": "节日氛围推广"},
        ]
    }


# ====== 彩蛋接口：真·AI视频生成（VIP功能） ======

@router.post("/api/easter-egg/ai-video")
async def create_video_endpoint(request: dict):
    """
    隐藏彩蛋：真·AI视频生成（双Provider容灾）
    优先通义万相 → 备用Seedance
    """
    secret = request.get("secret_key", "")
    if secret != "shopkeeper-demo-2026":
        return {"status": "denied", "message": "彩蛋未解锁"}

    if not is_any_cloud_available():
        return {
            "status": "unavailable",
            "message": "视频生成服务未配置。设置 WANX_ENABLED=true 或 SEEDANCE_ENABLED=true",
        }

    req = VideoGenRequest(
        image_uri=request.get("image_uri", ""),
        prompt=request.get("prompt", "美食展示视频，运镜流畅，食欲满满"),
        duration=request.get("duration", 5),
    )
    result = await create_video(req)
    return result.model_dump()


@router.get("/api/easter-egg/ai-video/{task_id}")
async def query_video_endpoint(task_id: str, secret_key: str = ""):
    """查询AI视频任务状态"""
    if secret_key != "shopkeeper-demo-2026":
        return {"status": "denied", "message": "彩蛋未解锁"}

    result = await query_video_task(task_id)
    return result.model_dump()
