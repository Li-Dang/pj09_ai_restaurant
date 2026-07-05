// 营销场景类型
export type SceneType = "new_product" | "promotion" | "holiday";

// 场景配置
export interface SceneConfig {
  key: SceneType;
  label: string;
  icon: string;
  prompt: string;
  color: string;
}

// 图片资产
export interface ImageAsset {
  uri: string;
  width: number;
  height: number;
  fileName?: string;
}

// AI分析结果 (来自VLM)
export interface VisionAnalysis {
  description: string;       // "这是一盘酸菜鱼，汤汁浓郁，有辣椒"
  objects: string[];         // ["酸菜鱼", "辣椒", "香菜"]
  style: string;             // "川菜/麻辣/热菜"
  colors: string[];          // ["红色", "金色", "绿色"]
  quality: "good" | "blurry" | "dark";
}

// AI生成的文案
export interface GeneratedCopy {
  douyinTitle: string;       // 抖音标题
  douyinScript: string;      // 抖音口播脚本
  wechatMoment: string;      // 朋友圈文案
  hashtags: string[];        // 标签
  posterText: string;        // 海报文案
}

// 图片优化结果
export interface EnhancedImage {
  originalUri: string;
  enhancedUri: string;
  thumbnailUri: string;
}

// 视频合成任务
export interface VideoTask {
  id: string;
  sceneType: SceneType;
  images: EnhancedImage[];
  copy: GeneratedCopy;
  bgmUri: string;
  status: "pending" | "processing" | "completed" | "failed";
  outputUri?: string;
  progress: number; // 0-100
}

// API 请求/响应
export interface GenerateRequest {
  sceneType: SceneType;
  images: ImageAsset[];
  voiceNote?: string;
}

export interface GenerateResponse {
  taskId: string;
  analysis: VisionAnalysis;
  copy: GeneratedCopy;
  enhancedImages: EnhancedImage[];
  isFallback: boolean;
}

export interface LocalVideoResponse {
  taskId: string;
  videoUrl: string;
  duration: number;
}

// 应用状态
export interface AppState {
  currentScene: SceneType;
  selectedImages: ImageAsset[];
  voiceNote: string;
  isLoading: boolean;
  loadingText: string;
  result: GenerateResponse | null;
  videoTask: VideoTask | null;
}
