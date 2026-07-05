"""
LangGraph StateGraph - 店长AI助手核心Agent工作流

工作流：
  [输入] → 节点1(VLM分析) → 节点2(文案生成) → 节点3(图片优化) → 节点4(任务分发) → [输出]

错误处理：每个节点内置try/catch，失败时自动降级
"""
import os
import uuid
import operator
from typing import TypedDict, Annotated, Sequence, Optional

from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver

from app.models.schemas import (
    GenerateRequest,
    GenerateResponse,
    VisionAnalysis,
    GeneratedCopy,
    EnhancedImage,
    SceneType,
)
from app.services.vlm import analyze_images
from app.services.copywriter import generate_copy
from app.services.image_enhance import enhance_images
from app.services.real_video_gen import get_video_mode, VideoGenMode


# LangGraph State 定义
class AgentState(TypedDict):
    # 输入
    images: list
    scene_type: str
    voice_note: str
    # 中间结果
    vision_analysis: Optional[dict]
    generated_copy: Optional[dict]
    enhanced_images: Optional[list]
    # 错误跟踪
    errors: Annotated[list, operator.add]
    # VIP/彩蛋标识
    is_vip: bool
    # 最终输出
    task_id: str
    is_fallback: bool


# 节点1：VLM视觉分析
async def node_vision_analysis(state: AgentState) -> dict:
    """调用Qwen-VL分析图片内容"""
    try:
        analysis: VisionAnalysis = await analyze_images(
            images=state["images"],
            voice_note=state.get("voice_note", ""),
            scene_type=state.get("scene_type", "new_product"),
        )
        return {"vision_analysis": analysis.model_dump()}
    except Exception as e:
        print(f"VLM分析失败: {e}")
        return {
            "vision_analysis": VisionAnalysis(
                description=f"图片内容分析（降级模式）：包含{len(state['images'])}张美食图片",
                objects=["美食", "菜品"],
                style="餐饮美食",
                colors=["金色", "红色"],
                quality="good",
            ).model_dump(),
            "errors": [f"vision_analysis_error: {str(e)}"],
            "is_fallback": True,
        }


# 节点2：文案生成
async def node_copy_generation(state: AgentState) -> dict:
    """调用Kimi生成营销文案"""
    try:
        analysis = VisionAnalysis(**state["vision_analysis"])
        copy: GeneratedCopy = await generate_copy(
            analysis=analysis,
            scene_type=state.get("scene_type", "new_product"),
            voice_note=state.get("voice_note", ""),
        )
        return {"generated_copy": copy.model_dump()}
    except Exception as e:
        print(f"文案生成失败: {e}")
        fallback = GeneratedCopy(
            douyin_title="🔥 美味来袭！",
            douyin_script="精选食材，匠心烹制，每一口都是享受！限时优惠，快来打卡吧～",
            wechat_moment="今日推荐 | 匠心之作\n\n精选食材，用心烹制\n📍地址：点击定位",
            hashtags=["美食探店", "本地美食", "美食推荐"],
            poster_text="美味推荐",
        )
        return {
            "generated_copy": fallback.model_dump(),
            "errors": [f"copy_generation_error: {str(e)}"],
            "is_fallback": True,
        }


# 节点3：图片优化
async def node_image_enhancement(state: AgentState) -> dict:
    """调用阿里云API优化图片画质"""
    try:
        images = state["images"]
        enhanced: list[EnhancedImage] = await enhance_images(images)
        return {
            "enhanced_images": [img.model_dump() for img in enhanced]
        }
    except Exception as e:
        print(f"图片优化失败: {e}")
        # 降级：使用原图
        fallback_images = [
            EnhancedImage(
                original_uri=img.get("uri", ""),
                enhanced_uri=img.get("uri", ""),
                thumbnail_uri=img.get("uri", ""),
            ).model_dump()
            for img in state["images"]
        ]
        return {
            "enhanced_images": fallback_images,
            "errors": [f"image_enhance_error: {str(e)}"],
            "is_fallback": True,
        }


# 节点4：任务分发
def node_task_dispatch(state: AgentState) -> dict:
    """
    组装最终结果，判断视频生成模式。

    决策逻辑：
    - 默认：local_ffmpeg（客户端本地合成，免费，99%用户）
    - 彩蛋/VIP：kling_api（可灵云端AI生成，3元/次）
      触发条件：KLING_ENABLED=true + 用户VIP标识
    """
    scene_type = state.get("scene_type", "new_product")
    is_vip = state.get("is_vip", False)

    video_mode = get_video_mode(scene_type, is_vip=is_vip)

    return {
        "task_id": state.get("task_id", str(uuid.uuid4())),
        "video_mode": video_mode.value,
    }


# 构建StateGraph
def build_graph() -> StateGraph:
    """构建LangGraph工作流"""
    workflow = StateGraph(AgentState)

    # 添加节点
    workflow.add_node("run_vision_analysis", node_vision_analysis)
    workflow.add_node("run_copy_generation", node_copy_generation)
    workflow.add_node("run_image_enhancement", node_image_enhancement)
    workflow.add_node("run_task_dispatch", node_task_dispatch)

    # 定义边（执行顺序）
    workflow.set_entry_point("run_vision_analysis")
    workflow.add_edge("run_vision_analysis", "run_copy_generation")
    workflow.add_edge("run_copy_generation", "run_image_enhancement")
    workflow.add_edge("run_image_enhancement", "run_task_dispatch")
    workflow.add_edge("run_task_dispatch", END)

    # 编译（带内存checkpoint）
    memory = MemorySaver()
    app = workflow.compile(checkpointer=memory)
    return app


# 全局Graph实例
agent_graph = build_graph()


async def run_agent(request: GenerateRequest) -> GenerateResponse:
    """执行Agent工作流并返回结果"""
    task_id = str(uuid.uuid4())

    initial_state: AgentState = {
        "images": [img.model_dump() for img in request.images],
        "scene_type": request.scene_type.value,
        "voice_note": request.voice_note or "",
        "vision_analysis": None,
        "generated_copy": None,
        "enhanced_images": None,
        "errors": [],
        "is_vip": False,  # Demo阶段默认非VIP
        "task_id": task_id,
        "is_fallback": False,
    }

    # 执行工作流
    config = {"configurable": {"thread_id": task_id}}
    final_state = await agent_graph.ainvoke(initial_state, config)

    # 构建响应
    return GenerateResponse(
        task_id=task_id,
        analysis=VisionAnalysis(**final_state["vision_analysis"]),
        generated_copy=GeneratedCopy(**final_state["generated_copy"]),
        enhanced_images=[
            EnhancedImage(**img) for img in final_state["enhanced_images"]
        ],
        is_fallback=final_state.get("is_fallback", False),
    )
