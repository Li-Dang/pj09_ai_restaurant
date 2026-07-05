import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";

interface Props {
  videoUri: string | null;
  isGenerating: boolean;
  onGenerate: () => void;
  onPreview: () => void;
  onSave: () => void;
}

export function VideoActionCard({
  videoUri,
  isGenerating,
  onGenerate,
  onPreview,
  onSave,
}: Props) {
  const hasVideo = Boolean(videoUri);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.iconBox}>
          <Text style={styles.icon}>🎬</Text>
        </View>
        <View style={styles.titleWrap}>
          <Text style={styles.eyebrow}>视频生成</Text>
          <Text style={styles.title}>推广短视频</Text>
          <Text style={styles.subtitle}>
            {hasVideo ? "视频已生成，可保存到相册" : "根据图片和文案生成竖屏营销视频"}
          </Text>
        </View>
      </View>

      <View style={styles.statusBox}>
        <Text style={styles.statusLabel}>
          {isGenerating ? "正在合成" : hasVideo ? "已生成" : "等待生成"}
        </Text>
        <Text style={styles.statusText}>
          {isGenerating
            ? "正在准备图片、字幕和节奏"
            : hasVideo
            ? "可以保存，或重新生成一个版本"
            : "先生成推广内容，再生成视频"}
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.primaryBtn, isGenerating && styles.btnDisabled]}
          onPress={onGenerate}
          disabled={isGenerating}
          activeOpacity={0.78}
        >
          {isGenerating ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Text style={styles.primaryText}>
              {hasVideo ? "重新生成" : "生成视频"}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.previewBtn, !hasVideo && styles.saveBtnDisabled]}
          onPress={onPreview}
          disabled={!hasVideo || isGenerating}
          activeOpacity={0.78}
        >
          <Text style={[styles.previewText, !hasVideo && styles.saveTextDisabled]}>
            预览播放
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveBtn, !hasVideo && styles.saveBtnDisabled]}
          onPress={onSave}
          disabled={!hasVideo || isGenerating}
          activeOpacity={0.78}
        >
          <Text style={[styles.saveText, !hasVideo && styles.saveTextDisabled]}>
            保存视频
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 18,
    borderRadius: 22,
    backgroundColor: "#1E1B18",
    padding: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#FF6B35",
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    fontSize: 26,
  },
  titleWrap: {
    flex: 1,
  },
  eyebrow: {
    color: "#FFC3A8",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 2,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "900",
  },
  subtitle: {
    color: "#C8BDB5",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  statusBox: {
    marginTop: 16,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.08)",
    padding: 14,
  },
  statusLabel: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 4,
  },
  statusText: {
    color: "#D8D0CA",
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  primaryBtn: {
    flex: 1.15,
    borderRadius: 14,
    backgroundColor: "#FF6B35",
    paddingVertical: 14,
    alignItems: "center",
  },
  btnDisabled: {
    opacity: 0.8,
  },
  primaryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },
  previewBtn: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingVertical: 14,
    alignItems: "center",
  },
  previewText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  saveBtn: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    paddingVertical: 14,
    alignItems: "center",
  },
  saveBtnDisabled: {
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  saveText: {
    color: "#1E1B18",
    fontSize: 15,
    fontWeight: "900",
  },
  saveTextDisabled: {
    color: "#AFA7A0",
  },
});
