import { EnhancedImage, GeneratedCopy } from "../types";

export type ContentSectionKey = "douyin" | "wechat" | "xiaohongshu" | "poster";

export interface ContentSection {
  key: ContentSectionKey;
  title: string;
  subtitle: string;
  accentColor: string;
  copyText: string;
  posterImages?: EnhancedImage[];
}

function formatTags(tags: string[]): string {
  return tags.map((tag) => `#${tag}`).join(" ");
}

function buildXiaohongshuCopy(copy: GeneratedCopy): string {
  const tags = formatTags(["本地探店", "新鲜现做", ...copy.hashtags.slice(0, 4)]);
  return [
    "姐妹们，这家真的可以冲。",
    "",
    copy.douyinScript.replace(/\n{2,}/g, "\n").slice(0, 180),
    "",
    "适合拍照、聚餐、带朋友尝鲜，重点是出品看起来很有食欲。",
    "",
    tags,
  ].join("\n");
}

export function buildContentSections(
  copy: GeneratedCopy,
  images: EnhancedImage[]
): ContentSection[] {
  return [
    {
      key: "douyin",
      title: "抖音文案",
      subtitle: "标题 + 口播脚本 + 标签",
      accentColor: "#FF5A3C",
      copyText: `${copy.douyinTitle}\n\n${copy.douyinScript}\n\n${formatTags(copy.hashtags)}`,
    },
    {
      key: "xiaohongshu",
      title: "小红书",
      subtitle: "更像探店笔记的种草表达",
      accentColor: "#E9435E",
      copyText: buildXiaohongshuCopy(copy),
    },
    {
      key: "wechat",
      title: "朋友圈",
      subtitle: "适合直接发布的熟人种草文案",
      accentColor: "#20B26B",
      copyText: `${copy.wechatMoment}\n\n${formatTags(copy.hashtags)}`,
    },
    {
      key: "poster",
      title: "精美海报",
      subtitle: "主视觉文案，可搭配菜品图使用",
      accentColor: "#8E5CF7",
      copyText: `${copy.posterText}\n\n${formatTags(copy.hashtags)}`,
      posterImages: images.slice(0, 3),
    },
  ];
}
