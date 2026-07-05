import { EnhancedImage, GeneratedCopy } from "../types";
import { buildContentSections } from "./contentSections";

const sampleCopy: GeneratedCopy = {
  douyinTitle: "新品首发",
  douyinScript: "新鲜现做，热气腾腾，适合今天就来尝鲜。",
  wechatMoment: "今日推荐，新鲜现做。",
  hashtags: ["本地美食", "新品推荐"],
  posterText: "新鲜现做",
};

const sampleImages: EnhancedImage[] = [
  {
    originalUri: "file:///one.jpg",
    enhancedUri: "file:///one.jpg",
    thumbnailUri: "file:///one.jpg",
  },
];

const sections = buildContentSections(sampleCopy, sampleImages);

if (sections.length !== 4) {
  throw new Error("Expected four generated content sections");
}

const expectedOrder = ["douyin", "xiaohongshu", "wechat", "poster"];
const actualOrder = sections.map((section) => section.key);
if (actualOrder.join(",") !== expectedOrder.join(",")) {
  throw new Error(`Expected section order ${expectedOrder.join(",")}`);
}

for (const section of sections) {
  if (!section.copyText.trim()) {
    throw new Error(`Expected ${section.title} to expose copyable text`);
  }
}
