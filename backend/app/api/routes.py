"""
API路由定义 - 全部AI服务支持双Provider（阿里云百炼 + 火山引擎）
"""
import os
import uuid
import tempfile
import subprocess
from typing import List
from urllib.parse import unquote

from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import FileResponse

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
VIDEO_DIR = os.path.join(tempfile.gettempdir(), "shopkeeper_videos")
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(VIDEO_DIR, exist_ok=True)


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


def _resolve_uploaded_file_uri(uri: str) -> str:
    if not uri.startswith("file://"):
        raise HTTPException(status_code=400, detail="视频生成仅支持已上传图片")

    path = unquote(uri.replace("file://", "", 1))
    path = os.path.abspath(path)
    upload_root = os.path.abspath(UPLOAD_DIR)

    if not path.startswith(upload_root) or not os.path.exists(path):
        raise HTTPException(status_code=400, detail="图片文件不存在或路径非法")

    return path


@router.post("/api/local-video")
async def create_local_video(request: dict):
    """本地调试视频生成：使用电脑端FFmpeg把上传图片合成为可预览mp4"""
    image_uris = request.get("imageUris", [])
    if not image_uris:
        raise HTTPException(status_code=400, detail="至少需要1张图片生成视频")
    if len(image_uris) > 9:
        raise HTTPException(status_code=400, detail="最多支持9张图片")

    image_paths = [_resolve_uploaded_file_uri(uri) for uri in image_uris]
    task_id = uuid.uuid4().hex
    list_path = os.path.join(VIDEO_DIR, f"{task_id}.txt")
    output_path = os.path.join(VIDEO_DIR, f"{task_id}.mp4")

    with open(list_path, "w", encoding="utf-8") as f:
        for path in image_paths:
            safe_path = path.replace("\\", "/").replace("'", "'\\''")
            f.write(f"file '{safe_path}'\n")
            f.write("duration 3\n")
        safe_last = image_paths[-1].replace("\\", "/").replace("'", "'\\''")
        f.write(f"file '{safe_last}'\n")

    cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        list_path,
        "-vf",
        "scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p",
        "-r",
        "30",
        "-movflags",
        "+faststart",
        output_path,
    ]

    try:
        subprocess.run(cmd, check=True, capture_output=True, text=True, timeout=60)
    except FileNotFoundError:
        raise HTTPException(status_code=500, detail="未找到FFmpeg，请检查电脑环境")
    except subprocess.CalledProcessError as e:
        detail = e.stderr[-500:] if e.stderr else "FFmpeg生成失败"
        raise HTTPException(status_code=500, detail=detail)
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=500, detail="视频生成超时")

    return {
        "taskId": task_id,
        "videoUrl": f"/api/videos/{task_id}.mp4",
        "duration": len(image_paths) * 3,
    }


@router.get("/api/videos/{filename}")
async def get_video_file(filename: str):
    if not filename.endswith(".mp4") or "/" in filename or "\\" in filename:
        raise HTTPException(status_code=400, detail="非法视频文件名")

    path = os.path.join(VIDEO_DIR, filename)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="视频不存在")

    return FileResponse(path, media_type="video/mp4", filename=filename)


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
