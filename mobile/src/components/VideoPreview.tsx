import React, { useState } from "react";
import {
  View, Text, Image, TouchableOpacity, StyleSheet, Alert,
  Dimensions, ActivityIndicator,
} from "react-native";
import { saveToGallery } from "../utils/gallery";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

interface Props {
  videoUri: string;
  onClose: () => void;
  onRegenerate: () => void;
}

export function VideoPreview({ videoUri, onClose, onRegenerate }: Props) {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try { await saveToGallery(videoUri); }
    finally { setIsSaving(false); }
  };

  return (
    <View style={styles.container}>
      <View style={styles.videoContainer}>
        <Text style={styles.playIcon}>🎬</Text>
        <Text style={styles.videoLabel}>视频已生成</Text>
        <Text style={styles.videoHint}>保存到相册后即可播放</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={[styles.btn, styles.saveBtn]} onPress={handleSave} disabled={isSaving} activeOpacity={0.7}>
          {isSaving ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.btnText}>💾 保存到相册</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.regenBtn]} onPress={onRegenerate} activeOpacity={0.7}>
          <Text style={styles.regenBtnText}>🔄 重新生成</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.closeBtn]} onPress={onClose} activeOpacity={0.7}>
          <Text style={styles.closeBtnText}>✕ 关闭</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFill, backgroundColor: "#000", zIndex: 2000 },
  videoContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  playIcon: { fontSize: 64, marginBottom: 16 },
  videoLabel: { fontSize: 20, fontWeight: "700", color: "#FFF", marginBottom: 8 },
  videoHint: { fontSize: 14, color: "#999" },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12, padding: 20, paddingBottom: 40 },
  btn: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12, alignItems: "center", minWidth: 140 },
  saveBtn: { backgroundColor: "#FF6B35" },
  btnText: { color: "#FFF", fontSize: 16, fontWeight: "700" },
  regenBtn: { backgroundColor: "#2D2D2D" },
  regenBtnText: { color: "#AAA", fontSize: 14 },
  closeBtn: { backgroundColor: "transparent", minWidth: 80 },
  closeBtnText: { color: "#666", fontSize: 14 },
});
