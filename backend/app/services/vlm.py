"""
VLM视觉分析服务 - 双Provider：阿里云百炼 + 火山引擎
"""
from app.models.schemas import VisionAnalysis
from app.services.providers import (
    DASHSCOPE_API_KEY, ARK_API_KEY,
    DASHSCOPE_CHAT_URL, ARK_CHAT_URL,
    ChatProvider, openai_chat,
)

# Provider配置
ALIBABA_VL = ChatProvider(
    name="Alibaba-VL",
    api_key=DASHSCOPE_API_KEY,
    endpoint=DASHSCOPE_CHAT_URL,
    model="qwen-vl-max",
    timeout=30.0,
)

VOLCANO_VL = ChatProvider(
    name="Volcano-VL",
    api_key=ARK_API_KEY,
    endpoint=ARK_CHAT_URL,
    model="doubao-seed-1-6-vision-250815",
    timeout=30.0,
)


async def analyze_images(
    images: list, voice_note: str = "", scene_type: str = "new_product"
) -> VisionAnalysis:
    """调用VLM分析图片内容 — 阿里云优先 → 火山引擎备用 → 本地降级"""

    messages = _build_vlm_messages(images, voice_note, scene_type)

    # 1. 阿里云百炼
    if DASHSCOPE_API_KEY:
        try:
            return await _call_vlm(ALIBABA_VL, messages)
        except Exception as e:
            print(f"[Alibaba-VL] failed: {e}")

    # 2. 火山引擎
    if ARK_API_KEY:
        try:
            return await _call_vlm(VOLCANO_VL, messages)
        except Exception as e:
            print(f"[Volcano-VL] failed: {e}")

    # 3. 本地降级
    return _local_fallback_analysis(images, voice_note, scene_type)


async def _call_vlm(provider: ChatProvider, messages: list) -> VisionAnalysis:
    text = await openai_chat(provider, messages, max_tokens=500)
    return _parse_vlm_response(text)


def _build_vlm_messages(images: list, voice_note: str, scene_type: str) -> list:
    prompts = {
        "new_product": "这是一道新品菜，请详细描述其外观、色泽、配料和摆盘风格",
        "promotion": "这是一道促销菜品，请描述其外观特点，突出诱人的卖相",
        "holiday": "这是一道节日菜品，请描述其外观，突出节日氛围和精致感",
    }
    prompt = prompts.get(scene_type, prompts["new_product"])
    if voice_note:
        prompt += f"，商家补充说明：{voice_note}"

    content = [{"type": "text", "text": prompt}]
    for img in images:
        content.append({"type": "image_url", "image_url": {"url": img.uri}})

    return [{"role": "user", "content": content}]


def _parse_vlm_response(text: str) -> VisionAnalysis:
    food_keywords = [
        "酸菜鱼", "火锅", "烧烤", "甜点", "面条", "米饭", "烤鸭", "海鲜",
        "川菜", "粤菜", "日料", "西餐", "小吃", "饮品", "蛋糕", "沙拉",
        "牛排", "炸鸡", "包子", "饺子", "汤", "面", "粉", "菜",
    ]
    style_keywords = [
        "川菜", "粤菜", "日料", "韩式", "西餐", "烧烤", "火锅", "小吃",
        "甜点", "麻辣", "清淡", "精致", "家常", "高端", "快餐", "创意",
    ]
    color_keywords = ["红色", "金色", "绿色", "黄色", "白色", "黑色", "棕色"]

    found_foods = [kw for kw in food_keywords if kw in text]
    found_styles = [kw for kw in style_keywords if kw in text]
    found_colors = [kw for kw in color_keywords if kw in text]

    return VisionAnalysis(
        description=text[:200],
        objects=found_foods if found_foods else ["美食", "菜品"],
        style=found_styles[0] if found_styles else "餐饮美食",
        colors=found_colors if found_colors else ["金色", "红色"],
        quality="good",
    )


def _local_fallback_analysis(
    images: list, voice_note: str, scene_type: str
) -> VisionAnalysis:
    scene_descriptions = {
        "new_product": f"分析{len(images)}张新品菜品图片：色泽诱人，摆盘精致",
        "promotion": f"分析{len(images)}张促销菜品图片：分量十足，卖相诱人",
        "holiday": f"分析{len(images)}张节日菜品图片：氛围浓厚，精致美观",
    }
    description = scene_descriptions.get(scene_type, scene_descriptions["new_product"])
    if voice_note:
        description += f"，商家强调：{voice_note}"

    return VisionAnalysis(
        description=description,
        objects=["美食", "菜品"],
        style="餐饮美食",
        colors=["金色", "红色"],
        quality="good",
    )
