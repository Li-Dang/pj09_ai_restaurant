import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { Alert, Platform } from "react-native";
import { ImageAsset } from "../types";

export async function requestMediaPermissions(): Promise<boolean> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== "granted") {
    Alert.alert("权限不足", "请允许访问相册以选择图片");
    return false;
  }
  return true;
}

export async function pickImages(maxCount = 9): Promise<ImageAsset[]> {
  const hasPermission = await requestMediaPermissions();
  if (!hasPermission) return [];

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    selectionLimit: maxCount,
    quality: 0.9,
    base64: false,
  });

  if (result.canceled) return [];

  return result.assets.map((asset) => ({
    uri: asset.uri,
    width: asset.width,
    height: asset.height,
    fileName: asset.fileName || "photo_" + Date.now() + ".jpg",
  }));
}

export async function takePhoto(): Promise<ImageAsset | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== "granted") {
    Alert.alert("权限不足", "请允许访问相机以拍照");
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    quality: 0.9,
    base64: false,
  });

  if (result.canceled) return null;

  const asset = result.assets[0];
  return {
    uri: asset.uri,
    width: asset.width,
    height: asset.height,
    fileName: asset.fileName || "camera_" + Date.now() + ".jpg",
  };
}

export async function getFileInfo(uri: string) {
  return FileSystem.getInfoAsync(uri);
}

export function getThumbnailUri(uri: string, size = 200): string {
  return uri + "?x-oss-process=image/resize,m_fill,w_" + size + ",h_" + size;
}
