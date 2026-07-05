import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import { saveToGallery } from "../utils/gallery";

interface Props {
  videoUri: string;
  onClose: () => void;
  onRegenerate: () => void;
}

export function VideoPreview({ videoUri, onClose, onRegenerate }: Props) {
  const [isSaving, setIsSaving] = useState(false);
  const player = useVideoPlayer({ uri: videoUri }, (videoPlayer) => {
    videoPlayer.loop = true;
    videoPlayer.play();
  });

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveToGallery(videoUri);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.previewHeader}>
        <Text style={styles.title}>视频预览</Text>
        <TouchableOpacity style={styles.closeChip} onPress={onClose}>
          <Text style={styles.closeText}>关闭</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.videoFrame}>
        <VideoView
          style={styles.video}
          player={player}
          fullscreenOptions={{ enable: true }}
          allowsPictureInPicture
          nativeControls
        />
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.btn, styles.saveBtn]}
          onPress={handleSave}
          disabled={isSaving}
          activeOpacity={0.75}
        >
          {isSaving ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Text style={styles.btnText}>保存到相册</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.regenBtn]}
          onPress={onRegenerate}
          activeOpacity={0.75}
        >
          <Text style={styles.regenBtnText}>重新生成</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#0F0E0D",
    zIndex: 2000,
    paddingHorizontal: 18,
    paddingTop: 54,
    paddingBottom: 34,
  },
  previewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
  },
  closeChip: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  closeText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  videoFrame: {
    flex: 1,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#000000",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 18,
  },
  btn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: "center",
  },
  saveBtn: {
    backgroundColor: "#FF6B35",
  },
  btnText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "900",
  },
  regenBtn: {
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  regenBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
});
