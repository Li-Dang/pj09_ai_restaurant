import { Alert } from "react-native";
import * as FileSystem from "expo-file-system/legacy";

async function ensureLocalVideoUri(videoUri: string): Promise<string> {
  if (!videoUri.startsWith("http")) {
    return videoUri;
  }

  const targetUri = `${FileSystem.cacheDirectory}shopkeeper_video_${Date.now()}.mp4`;
  const result = await FileSystem.downloadAsync(videoUri, targetUri);
  return result.uri;
}

export async function saveToGallery(videoUri: string): Promise<boolean> {
  try {
    const MediaLibrary = await import("expo-media-library");
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("权限不足", "请允许保存到相册");
      return false;
    }
    const localUri = await ensureLocalVideoUri(videoUri);
    await MediaLibrary.saveToLibraryAsync(localUri);
    Alert.alert("保存成功", "视频已保存到相册");
    return true;
  } catch (error) {
    Alert.alert("保存失败", "请检查存储权限");
    return false;
  }
}
