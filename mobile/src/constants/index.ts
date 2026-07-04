import { SceneConfig } from "../types";

export const SCENES: SceneConfig[] = [
  {
    key: "new_product",
    label: "新品上市",
    icon: "🆕",
    color: "#FF6B35",
    prompt: `你是资深餐饮营销专家。商家推出了一道新品，请根据上传的图片，生成诱人的推广内容。
要求：
1. 突出"新"的稀缺感和尝鲜心理
2. 文案要有画面感，让人看了就想吃
3. 标签要覆盖美食、本地生活类热门话题`,
  },
  {
    key: "promotion",
    label: "限时促销",
    icon: "🔥",
    color: "#E74C3C",
    prompt: `你是资深餐饮营销专家。商家正在进行限时促销活动，请根据上传的图片，生成有紧迫感的推广内容。
要求：
1. 突出优惠力度和限时感
2. 制造"不买就亏"的心理
3. 文案要有行动号召力`,
  },
  {
    key: "holiday",
    label: "节日营销",
    icon: "🎉",
    color: "#9B59B6",
    prompt: `你是资深餐饮营销专家。商家想在节日期间推广，请根据上传的图片，生成节日氛围浓厚的推广内容。
要求：
1. 结合当前节日氛围
2. 文案温馨有感染力
3. 适合家庭聚餐、朋友聚会场景`,
  },
];

export const API_BASE_URL = "http://localhost:8000"; // 开发时替换为实际后端IP

export const BGM_LIST = [
  { name: "轻快美食", uri: "bgm_food_light" },
  { name: "热闹推广", uri: "bgm_promo_hot" },
  { name: "温馨餐厅", uri: "bgm_warm" },
];

export const VIDEO_CONFIG = {
  imageDuration: 5,      // 每张图片展示秒数
  transitionDuration: 0.5, // 转场时长
  fps: 30,
  outputWidth: 1080,
  outputHeight: 1920,    // 竖屏9:16
};

export const TIMEOUT = {
  apiRequest: 30000,     // 30秒超时
  videoSynthesis: 60000, // 60秒超时
};
