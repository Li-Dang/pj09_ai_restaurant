"""
文案生成服务 - 双Provider：阿里云百炼 + 火山引擎
"""
import json
from app.models.schemas import GeneratedCopy, VisionAnalysis
from app.services.providers import (
    DASHSCOPE_API_KEY, ARK_API_KEY,
    DASHSCOPE_CHAT_URL, ARK_CHAT_URL,
    ChatProvider, openai_chat,
)

# Provider配置
ALIBABA_COPY = ChatProvider(
    name="Alibaba-Copy",
    api_key=DASHSCOPE_API_KEY,
    endpoint=DASHSCOPE_CHAT_URL,
    model="qwen-max",
    timeout=60.0,
)

VOLCANO_COPY = ChatProvider(
    name="Volcano-Copy",
    api_key=ARK_API_KEY,
    endpoint=ARK_CHAT_URL,
    model="doubao-seed-2-1-pro-260628",
    timeout=60.0,
)

SCENE_PROMPTS = {
    "new_product": """你是资深餐饮营销专家。商家推出了一道新品，请根据以下图片分析结果，生成诱人的推广内容。

图片分析：{analysis}

请生成以下内容（用JSON格式返回）：
1. douyin_title: 抖音短视频标题（15字以内，吸睛）
2. douyin_script: 抖音口播脚本（150字左右，口语化，有感染力）
3. wechat_moment: 朋友圈文案（100字左右，文艺精致）
4. hashtags: 5-7个热门话题标签
5. poster_text: 海报文案（10字以内，大字标题）

要求：
- 突出"新品"的稀缺感和尝鲜心理
- 文案要有画面感，让人看了就想吃
- 标签覆盖美食、本地生活类热门话题""",

    "promotion": """你是资深餐饮营销专家。商家正在进行限时促销活动，请根据以下图片分析结果，生成有紧迫感的推广内容。

图片分析：{analysis}

请生成以下内容（用JSON格式返回）：
1. douyin_title: 抖音短视频标题（15字以内，吸睛）
2. douyin_script: 抖音口播脚本（150字左右，口语化，有行动号召力）
3. wechat_moment: 朋友圈文案（100字左右，突出优惠）
4. hashtags: 5-7个热门话题标签
5. poster_text: 海报文案（10字以内，大字标题）

要求：
- 突出优惠力度和限时感
- 制造"不买就亏"的心理
- 文案要有行动号召力""",

    "holiday": """你是资深餐饮营销专家。商家想在节日期间推广，请根据以下图片分析结果，生成节日氛围浓厚的推广内容。

图片分析：{analysis}

请生成以下内容（用JSON格式返回）：
1. douyin_title: 抖音短视频标题（15字以内，吸睛）
2. douyin_script: 抖音口播脚本（150字左右，温馨有感染力）
3. wechat_moment: 朋友圈文案（100字左右，适合节日氛围）
4. hashtags: 5-7个热门话题标签
5. poster_text: 海报文案（10字以内，大字标题）

要求：
- 结合节日氛围
- 文案温馨有感染力
- 适合家庭聚餐、朋友聚会场景""",
}


async def generate_copy(
    analysis: VisionAnalysis, scene_type: str, voice_note: str = ""
) -> GeneratedCopy:
    """生成营销文案 — 阿里云优先 → 火山引擎备用 → 本地模板降级"""

    prompt = SCENE_PROMPTS.get(scene_type, SCENE_PROMPTS["new_product"]).format(
        analysis=analysis.description
    )
    if voice_note:
        prompt += f"\n\n商家补充说明：{voice_note}"

    # 1. 阿里云百炼
    if DASHSCOPE_API_KEY:
        try:
            return await _call_copy_provider(ALIBABA_COPY, prompt)
        except Exception as e:
            print(f"[Alibaba-Copy] failed: {e}")

    # 2. 火山引擎
    if ARK_API_KEY:
        try:
            return await _call_copy_provider(VOLCANO_COPY, prompt)
        except Exception as e:
            print(f"[Volcano-Copy] failed: {e}")

    # 3. 本地降级
    return _local_fallback_copy(scene_type, analysis, voice_note)


async def _call_copy_provider(provider: ChatProvider, prompt: str) -> GeneratedCopy:
    """调用LLM生成文案 + JSON解析"""
    messages = [
        {
            "role": "system",
            "content": "你是一个专业的餐饮营销文案生成器。请严格按照JSON格式返回结果，不要包含其他内容。",
        },
        {"role": "user", "content": prompt},
    ]

    result_text = await openai_chat(provider, messages, max_tokens=800, temperature=0.8)
    print(f"[{provider.name}] response: {result_text[:100]}...")

    return _parse_json_response(result_text)


def _parse_json_response(result_text: str) -> GeneratedCopy:
    """解析LLM返回的JSON"""
    try:
        if "```json" in result_text:
            result_text = result_text.split("```json")[1].split("```")[0]
        elif "```" in result_text:
            result_text = result_text.split("```")[1].split("```")[0]

        parsed = json.loads(result_text.strip())
        return GeneratedCopy(
            douyin_title=parsed.get("douyin_title", ""),
            douyin_script=parsed.get("douyin_script", ""),
            wechat_moment=parsed.get("wechat_moment", ""),
            hashtags=parsed.get("hashtags", []),
            poster_text=parsed.get("poster_text", ""),
        )
    except (json.JSONDecodeError, KeyError):
        lines = result_text.strip().split("\n")
        return GeneratedCopy(
            douyin_title=lines[0] if len(lines) > 0 else "🔥 新品首发！",
            douyin_script="\n".join(lines[1:5]) if len(lines) > 4 else result_text[:200],
            wechat_moment=result_text[:150],
            hashtags=["美食探店", "本地美食", "新品首发"],
            poster_text="新品上市",
        )


def _local_fallback_copy(
    scene_type: str, analysis: VisionAnalysis, voice_note: str = ""
) -> GeneratedCopy:
    templates = {
        "new_product": GeneratedCopy(
            douyin_title="🔥 新品首发！这味道绝了！",
            douyin_script=f"终于等到这一天！我们的新品正式上市啦！🎉\n\n{analysis.description[:50]}...\n\n精选上等食材，匠心烹制，每一口都是惊喜。\n\n限时尝鲜价，错过等半年！赶紧来打卡吧～",
            wechat_moment=f"新品上市 | 匠心之作 ✨\n\n{analysis.description[:50]}...\n\n📍地址：点击定位\n🕐营业时间：10:00-22:00",
            hashtags=["美食探店", "新品首发", "本地美食", "吃货日常", "美食推荐"],
            poster_text="新品上市\n匠心烹制",
        ),
        "promotion": GeneratedCopy(
            douyin_title="💥 限时特惠！错过等一年！",
            douyin_script=f"家人们！这次活动力度真的前所未有！💥\n\n{analysis.description[:50]}...\n\n全场低至5折，买一送一，还有隐藏福利等你来解锁！\n\n限时3天，手慢无！",
            wechat_moment=f"限时特惠 | 错过等一年 🔥\n\n全场低至5折！买一送一！\n{analysis.description[:50]}...\n\n📍地址：点击定位",
            hashtags=["限时优惠", "美食福利", "薅羊毛", "本地美食", "超值活动"],
            poster_text="限时特惠\n全场低至5折",
        ),
        "holiday": GeneratedCopy(
            douyin_title="🎊 节日特辑 | 团圆的味道",
            douyin_script=f"节日就要到了，想好带家人去哪里吃了吗？🎊\n\n{analysis.description[:50]}...\n\n我们家特别推出节日套餐，温馨的环境，精致的菜品，最适合家庭聚餐！\n\n带上家人，来一场温暖的团圆饭吧～",
            wechat_moment=f"节日特辑 | 团圆的味道 🎊\n\n特别推出节日限定套餐\n{analysis.description[:50]}...\n\n📍地址：点击定位",
            hashtags=["节日美食", "团圆饭", "家庭聚餐", "美食推荐", "温馨餐厅"],
            poster_text="节日限定\n团圆套餐",
        ),
    }
    return templates.get(scene_type, templates["new_product"])
