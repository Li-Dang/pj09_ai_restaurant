"""
店长AI助手 - 后端服务入口
FastAPI + LangGraph Agent

启动: uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""
import os
from contextlib import asynccontextmanager

# 加载环境变量必须早于 app.services.providers 导入
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), ".env"))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.agent.graph import agent_graph


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时
    print("[INFO] Shopkeeper AI Backend starting...")
    has_key = bool(os.getenv("DASHSCOPE_API_KEY"))
    vlm_status = "Qwen-VL (百炼)" if has_key else "fallback (local)"
    copy_status = "Qwen-Max (百炼)" if has_key else "fallback (template)"
    img_status = "Image-Enhance (百炼)" if has_key else "fallback (original)"
    print(f"   VLM: {vlm_status}")
    print(f"   Copywriter: {copy_status}")
    print(f"   Image Enhance: {img_status}")
    print(f"   LangGraph Agent: ready")

    yield

    # 关闭时
    print("[INFO] Shopkeeper AI Backend stopped")


app = FastAPI(
    title="店长AI助手 API",
    description="实体商家AI营销Agent - 跨平台Demo后端服务",
    version="1.0.0-demo",
    lifespan=lifespan,
)

# CORS配置（允许移动端跨域访问）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Demo阶段允许所有来源
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(router)


# 直接运行入口
if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info",
    )
