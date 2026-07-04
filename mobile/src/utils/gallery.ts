import { Alert } from "react-native";

export async function saveToGallery(videoUri: string): Promise<boolean> {
  try {
    const MediaLibrary = await import("expo-media-library");
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("权限不足", "请允许保存到相册");
      return false;
    }
    await MediaLibrary.saveToLibraryAsync(videoUri);
    Alert.alert("保存成功", "视频已保存到相册");
    return true;
  } catch (error) {
    Alert.alert("保存失败", "请检查存储权限");
    return false;
  }
}
