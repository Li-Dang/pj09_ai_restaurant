import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Share,
  Dimensions,
} from "react-native";
import { GeneratedCopy, EnhancedImage } from "../types";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface Props {
  copy: GeneratedCopy;
  images: EnhancedImage[];
  onGenerateVideo: () => void;
  isGeneratingVideo: boolean;
}

type TabKey = "douyin" | "wechat" | "poster";

export function ResultCard({
  copy,
  images,
  onGenerateVideo,
  isGeneratingVideo,
}: Props) {
  const [activeTab, setActiveTab] = useState<TabKey>("douyin");

  const handleShare = async () => {
    const content =
      activeTab === "douyin"
        ? `${copy.douyinTitle}\n\n${copy.douyinScript}\n\n${copy.hashtags.join(" ")}`
        : `${copy.wechatMoment}\n\n${copy.hashtags.join(" ")}`;

    await Share.share({ message: content });
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "douyin":
        return (
          <View style={styles.tabContent}>
            <Text style={styles.copyTitle}>📱 抖音文案</Text>
            <Text style={styles.douyinTitle}>{copy.douyinTitle}</Text>
            <Text style={styles.copyBody}>{copy.douyinScript}</Text>
          </View>
        );
      case "wechat":
        return (
          <View style={styles.tabContent}>
            <Text style={styles.copyTitle}>💬 朋友圈文案</Text>
            <Text style={styles.copyBody}>{copy.wechatMoment}</Text>
          </View>
        );
      case "poster":
        return (
          <View style={styles.tabContent}>
            <Text style={styles.copyTitle}>🎨 海报预览</Text>
            <View style={styles.posterPreview}>
              {images.slice(0, 3).map((img, i) => (
                <Image
                  key={i}
                  source={{ uri: img.enhancedUri }}
                  style={styles.posterImage}
                />
              ))}
            </View>
            <Text style={styles.posterText}>{copy.posterText}</Text>
          </View>
        );
    }
  };

  return (
    <View style={styles.container}>
      {/* 图片九宫格预览 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.imageStrip}
      >
        {images.map((img, i) => (
          <Image
            key={i}
            source={{ uri: img.thumbnailUri || img.enhancedUri }}
            style={styles.stripImage}
          />
        ))}
      </ScrollView>

      {/* Tab 切换 */}
      <View style={styles.tabs}>
        {(
          [
            { key: "douyin", label: "抖音文案" },
            { key: "wechat", label: "朋友圈" },
            { key: "poster", label: "海报" },
          ] as { key: TabKey; label: string }[]
        ).map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.tabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab内容 */}
      {renderTabContent()}

      {/* 标签 */}
      <View style={styles.hashtags}>
        {copy.hashtags.map((tag, i) => (
          <View key={i} style={styles.tag}>
            <Text style={styles.tagText}>#{tag}</Text>
          </View>
        ))}
      </View>

      {/* 操作按钮 */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.videoBtn]}
          onPress={onGenerateVideo}
          disabled={isGeneratingVideo}
          activeOpacity={0.7}
        >
          <Text style={styles.actionBtnText}>
            {isGeneratingVideo ? "⏳ 生成中..." : "🎬 生成视频"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.shareBtn]}
          onPress={handleShare}
          activeOpacity={0.7}
        >
          <Text style={styles.shareBtnText}>📤 分享</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  imageStrip: {
    flexGrow: 0,
    marginBottom: 16,
  },
  stripImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 8,
  },
  tabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#FF6B35",
  },
  tabText: {
    fontSize: 14,
    color: "#999",
  },
  tabTextActive: {
    color: "#FF6B35",
    fontWeight: "600",
  },
  tabContent: {
    minHeight: 100,
  },
  copyTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 8,
  },
  douyinTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111",
    marginBottom: 8,
  },
  copyBody: {
    fontSize: 15,
    color: "#444",
    lineHeight: 24,
  },
  posterPreview: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  posterImage: {
    width: (SCREEN_WIDTH - 80) / 3,
    height: (SCREEN_WIDTH - 80) / 3,
    borderRadius: 8,
  },
  posterText: {
    fontSize: 14,
    color: "#666",
    lineHeight: 22,
  },
  hashtags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 12,
    marginBottom: 16,
  },
  tag: {
    backgroundColor: "#FFF3E0",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    color: "#FF6B35",
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  videoBtn: {
    backgroundColor: "#FF6B35",
    flex: 2,
  },
  actionBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  shareBtn: {
    backgroundColor: "#F5F5F5",
    flex: 1,
  },
  shareBtnText: {
    color: "#333",
    fontSize: 16,
    fontWeight: "600",
  },
});
