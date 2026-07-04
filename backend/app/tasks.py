"""
Celery异步任务 - 处理视频合成等耗时操作
启动worker: celery -A app.tasks worker --loglevel=info
"""
import os
from celery import Celery

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "shopkeeper_ai",
    broker=REDIS_URL,
    backend=REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Shanghai",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=600,  # 10分钟超时
    task_soft_time_limit=300,  # 5分钟软超时
)


@celery_app.task(name="generate_video_from_images")
def generate_video_from_images(image_urls: list, copy_text: str, bgm: str) -> dict:
    """
    异步视频合成任务
    实际环境中调用FFmpeg或可灵API
    """
    # Demo阶段返回模拟结果
    return {
        "status": "completed",
        "video_url": f"video_output_{len(image_urls)}.mp4",
        "duration": len(image_urls) * 5,
        "message": "视频合成完成（Demo版使用本地FFmpegKit，此任务为云端备用）",
    }


@celery_app.task(name="generate_ai_video_kling")
def generate_ai_video_kling(image_url: str, prompt: str) -> dict:
    """
    真·AI视频生成（可灵API - VIP功能）
    """
    kling_api_key = os.getenv("KLING_API_KEY", "")

    if not kling_api_key:
        return {
            "status": "skipped",
            "message": "可灵API未配置，跳过真·视频生成",
        }

    # 调用可灵API的实际逻辑
    # import httpx
    # ...

    return {
        "status": "pending",
        "message": "可灵API调用需要异步轮询，请稍后查询结果",
    }


@celery_app.task(name="cleanup_temp_files")
def cleanup_temp_files():
    """定期清理临时文件"""
    import tempfile
    import shutil

    upload_dir = os.path.join(tempfile.gettempdir(), "shopkeeper_uploads")
    if os.path.exists(upload_dir):
        shutil.rmtree(upload_dir)
        os.makedirs(upload_dir, exist_ok=True)

    return {"status": "completed", "message": "临时文件清理完成"}
