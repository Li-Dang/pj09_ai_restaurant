import React, { useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  PanResponder,
  Easing,
  Alert,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { BlurView } from "expo-blur";
import { GeneratedCopy, EnhancedImage } from "../types";
import { buildContentSections, ContentSection } from "../utils/contentSections";
import {
  getCircularOffset,
  getCoverflowLayer,
  normalizeCarouselIndex,
} from "../utils/coverflowLayout";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface Props {
  copy: GeneratedCopy;
  images: EnhancedImage[];
}

export function ResultCard({ copy, images }: Props) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const dragX = useRef(new Animated.Value(0)).current;
  const sections = buildContentSections(copy, images);

  const settleToIndex = (nextIndex: number, travelDistance: number) => {
    dragX.stopAnimation();
    Animated.timing(dragX, {
      toValue: travelDistance,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      dragX.setValue(0);
      setCurrentIndex(normalizeCarouselIndex(nextIndex, sections.length));
    });
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onStartShouldSetPanResponderCapture: () => false,
    onMoveShouldSetPanResponder: (_, gesture) =>
      Math.abs(gesture.dx) > 12 &&
      Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.25,
    onMoveShouldSetPanResponderCapture: (_, gesture) =>
      Math.abs(gesture.dx) > 12 &&
      Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.25,
    onPanResponderGrant: () => {
      dragX.stopAnimation();
    },
    onPanResponderMove: (_, gesture) => {
      dragX.setValue(
        Math.max(-SWIPE_DISTANCE, Math.min(SWIPE_DISTANCE, gesture.dx))
      );
    },
    onPanResponderRelease: (_, gesture) => {
      const shouldGoNext =
        gesture.dx < -SWIPE_THRESHOLD || gesture.vx < -SWIPE_VELOCITY;
      const shouldGoPrev =
        gesture.dx > SWIPE_THRESHOLD || gesture.vx > SWIPE_VELOCITY;

      if (shouldGoNext) {
        settleToIndex(currentIndex + 1, -SWIPE_DISTANCE);
        return;
      }

      if (shouldGoPrev) {
        settleToIndex(currentIndex - 1, SWIPE_DISTANCE);
        return;
      }

      Animated.spring(dragX, {
        toValue: 0,
        tension: 120,
        friction: 12,
        useNativeDriver: true,
      }).start();
    },
    onPanResponderTerminate: () => {
      Animated.spring(dragX, {
        toValue: 0,
        tension: 120,
        friction: 12,
        useNativeDriver: true,
      }).start();
    },
  });

  const handleCopy = async (section: ContentSection) => {
    try {
      const ok = await Clipboard.setStringAsync(section.copyText);
      const pasted = await Clipboard.getStringAsync();

      if (!ok || pasted !== section.copyText) {
        throw new Error("clipboard verification failed");
      }

      Haptics.selectionAsync().catch(() => undefined);
      setCopiedKey(section.key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch (error) {
      console.log("复制失败:", error);
      Alert.alert("复制失败", "当前系统没有成功写入剪贴板，请再点一次试试");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>推广内容</Text>
          <Text style={styles.title}>一键生成推广内容</Text>
        </View>
        <Text style={styles.badge}>4套内容</Text>
      </View>

      <View style={styles.carouselStage} {...panResponder.panHandlers}>
        {sections.map((section, index) => {
          const offset = getCircularOffset(index, currentIndex, sections.length);
          const position = Animated.add(offset, Animated.divide(dragX, SWIPE_DISTANCE));
          const layer = getCoverflowLayer(offset);
          const isActive = offset === 0;
          const translateX = position.interpolate({
            inputRange: [-2, -1, 0, 1, 2],
            outputRange: [
              -CARD_WIDTH * 0.68,
              -CARD_WIDTH * 0.38,
              0,
              CARD_WIDTH * 0.38,
              CARD_WIDTH * 0.68,
            ],
            extrapolate: "clamp",
          });
          const translateY = position.interpolate({
            inputRange: [-2, -1, 0, 1, 2],
            outputRange: [46, 24, 0, 24, 46],
            extrapolate: "clamp",
          });
          const scale = position.interpolate({
            inputRange: [-2, -1, 0, 1, 2],
            outputRange: [0.68, 0.82, 1, 0.82, 0.68],
            extrapolate: "clamp",
          });
          const rotateY = position.interpolate({
            inputRange: [-2, -1, 0, 1, 2],
            outputRange: ["34deg", "18deg", "0deg", "-18deg", "-34deg"],
            extrapolate: "clamp",
          });

          return (
            <View
              key={section.key}
              pointerEvents={isActive ? "auto" : "none"}
              style={[styles.arcSlot, { zIndex: layer, elevation: layer }]}
            >
              <Animated.View
                style={[
                  styles.cardShell,
                  {
                    zIndex: layer,
                    elevation: layer + 5,
                    transform: [
                      { perspective: 1000 },
                      { translateX },
                      { translateY },
                      { rotateY },
                      { scale },
                    ],
                  },
                ]}
              >
                <View style={styles.section}>
                  <View
                    style={[
                      styles.sectionAccent,
                      { backgroundColor: section.accentColor },
                    ]}
                  />
                  <View
                    style={[
                      styles.sectionAccentRight,
                      { backgroundColor: section.accentColor },
                    ]}
                  />
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionTitleWrap}>
                      <Text style={styles.sectionTitle}>{section.title}</Text>
                      <Text style={styles.sectionSubtitle}>
                        {section.subtitle}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.copyBtn,
                        copiedKey === section.key && styles.copyBtnDone,
                      ]}
                      onPressIn={(event) => event.stopPropagation()}
                      onPress={() => handleCopy(section)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.copyBtnText,
                          copiedKey === section.key && styles.copyBtnTextDone,
                        ]}
                      >
                        {copiedKey === section.key ? "已复制" : "复制"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {section.posterImages && (
                    <View style={styles.posterPreview}>
                      {section.posterImages.map((img, i) => (
                        <Image
                          key={i}
                          source={{ uri: img.enhancedUri }}
                          style={styles.posterImage}
                        />
                      ))}
                    </View>
                  )}

                  <Text style={styles.copyBody}>
                    {section.copyText}
                  </Text>

                  {!isActive && (
                    <>
                      <BlurView
                        intensity={50}
                        tint="systemThickMaterialLight"
                        blurMethod="dimezisBlurView"
                        blurReductionFactor={2}
                        style={styles.sideCardBlur}
                      />
                      <View style={styles.sideCardVeil} />
                    </>
                  )}
                </View>
              </Animated.View>
            </View>
          );
        })}
      </View>

      <View style={styles.dots}>
        {sections.map((section, index) => (
          <View
            key={section.key}
            style={[
              styles.dot,
              index === currentIndex && {
                width: 18,
                backgroundColor: section.accentColor,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const CAROUSEL_WIDTH = SCREEN_WIDTH;
const CARD_WIDTH = Math.min(CAROUSEL_WIDTH * 0.9, 380);
const SWIPE_DISTANCE = CARD_WIDTH * 0.52;
const SWIPE_THRESHOLD = 42;
const SWIPE_VELOCITY = 0.36;

const styles = StyleSheet.create({
  container: {
    marginTop: 18,
    paddingTop: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 4,
  },
  eyebrow: {
    fontSize: 12,
    color: "#FF6B35",
    fontWeight: "700",
    marginBottom: 2,
  },
  title: {
    fontSize: 20,
    color: "#151515",
    fontWeight: "800",
  },
  badge: {
    backgroundColor: "#FFF1EA",
    color: "#FF6B35",
    fontSize: 13,
    fontWeight: "800",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  carouselStage: {
    height: 560,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  arcSlot: {
    position: "absolute",
    left: (CAROUSEL_WIDTH - CARD_WIDTH) / 2,
    top: 18,
    width: CARD_WIDTH,
    alignItems: "center",
    justifyContent: "center",
  },
  cardShell: {
    width: CARD_WIDTH,
    minHeight: 500,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
  },
  section: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: "#FFFDFB",
    paddingHorizontal: 18,
    paddingVertical: 16,
    overflow: "hidden",
  },
  sectionAccent: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  sectionAccentRight: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 10,
  },
  sectionTitleWrap: {
    flex: 1,
  },
  sectionTitle: {
    color: "#1B1B1B",
    fontSize: 17,
    fontWeight: "800",
  },
  sectionSubtitle: {
    color: "#8A8078",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  copyBtn: {
    borderRadius: 999,
    backgroundColor: "#1F1F1F",
    paddingHorizontal: 14,
    paddingVertical: 8,
    minWidth: 58,
    alignItems: "center",
  },
  copyBtnDone: {
    backgroundColor: "#E7F7EF",
  },
  copyBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  copyBtnTextDone: {
    color: "#13884F",
  },
  copyBody: {
    fontSize: 15,
    color: "#3A332E",
    lineHeight: 24,
  },
  posterPreview: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  posterImage: {
    width: (CARD_WIDTH - 52) / 3,
    height: (CARD_WIDTH - 52) / 3,
    borderRadius: 8,
  },
  sideCardBlur: {
    ...StyleSheet.absoluteFill,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "rgba(255,253,251,0.32)",
  },
  sideCardVeil: {
    ...StyleSheet.absoluteFill,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.28)",
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: "#E4DCD6",
  },
});
