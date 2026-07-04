import React from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { ImageAsset } from "../types";
import { pickImages, takePhoto } from "../utils/image";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const GRID_SPACING = 8;
const GRID_PADDING = 16;
const IMAGE_SIZE = (SCREEN_WIDTH - GRID_PADDING * 2 - GRID_SPACING * 2) / 3;

interface Props {
  images: ImageAsset[];
  onImagesChange: (images: ImageAsset[]) => void;
  disabled?: boolean;
}

export function ImagePickerGrid({
  images,
  onImagesChange,
  disabled,
}: Props) {
  const handlePickImages = async () => {
    const picked = await pickImages(9 - images.length);
    onImagesChange([...images, ...picked]);
  };

  const handleTakePhoto = async () => {
    const photo = await takePhoto();
    if (photo) {
      onImagesChange([...images, photo]);
    }
  };

  const handleRemove = (index: number) => {
    const updated = images.filter((_, i) => i !== index);
    onImagesChange(updated);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        上传图片 <Text style={styles.hint}>({images.length}/9)</Text>
      </Text>
      <View style={styles.grid}>
        {images.map((asset, index) => (
          <View key={index} style={styles.imageWrapper}>
            <Image source={{ uri: asset.uri }} style={styles.image} />
            {!disabled && (
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => handleRemove(index)}
              >
                <Text style={styles.removeBtnText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
        {images.length < 9 && !disabled && (
          <>
            <TouchableOpacity
              style={styles.addButton}
              onPress={handlePickImages}
              activeOpacity={0.6}
            >
              <Text style={styles.addIcon}>+</Text>
              <Text style={styles.addLabel}>相册</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.addButton}
              onPress={handleTakePhoto}
              activeOpacity={0.6}
            >
              <Text style={styles.addIcon}>📷</Text>
              <Text style={styles.addLabel}>拍照</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: GRID_PADDING,
    paddingTop: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  hint: {
    fontSize: 13,
    color: "#999",
    fontWeight: "400",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GRID_SPACING,
  },
  imageWrapper: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    borderRadius: 8,
    overflow: "hidden",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  removeBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  removeBtnText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "700",
  },
  addButton: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#E0E0E0",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FAFAFA",
  },
  addIcon: {
    fontSize: 28,
    color: "#999",
    marginBottom: 4,
  },
  addLabel: {
    fontSize: 12,
    color: "#999",
  },
});
