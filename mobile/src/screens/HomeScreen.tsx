import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SceneType, ImageAsset, GenerateResponse } from "../types";
import { SceneSelector } from "../components/SceneSelector";
import { ImagePickerGrid } from "../components/ImagePickerGrid";
import { LoadingOverlay } from "../components/LoadingOverlay";
import { ResultCard } from "../components/ResultCard";
import { VideoPreview } from "../components/VideoPreview";
import { SettingsModal } from "../components/SettingsModal";
import { VideoActionCard } from "../components/VideoActionCard";
import { apiService } from "../services/api";
import { cleanupCache } from "../utils/ffmpeg";
import { saveToGallery } from "../utils/gallery";

export function HomeScreen() {
  const [scene, setScene] = useState<SceneType>("new_product");
  const [images, setImages] = useState<ImageAsset[]>([]);
  const [voiceNote, setVoiceNote] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [showVideoPreview, setShowVideoPreview] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const loadingInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const startLoadingAnimation = useCallback(() => {
    setLoadingStep(0);
    let step = 0;
    loadingInterval.current = setInterval(() => {
      step = Math.min(step + 1, 3);
      setLoadingStep(step);
    }, 2500);
  }, []);

  const stopLoadingAnimation = useCallback(() => {
    if (loadingInterval.current) {
      clearInterval(loadingInterval.current);
      loadingInterval.current = null;
    }
  }, []);

  const handleGenerate = useCallback(async () => {
    if (images.length === 0) {
      Alert.alert("请上传图片", "至少需要1张图片才能生成推广内容");
      return;
    }

    setIsLoading(true);
    setVideoUri(null);
    setShowVideoPreview(false);
    setIsGeneratingVideo(false);
    startLoadingAnimation();

    try {
      // 先尝试后端API
      const apiResult = await apiService.generateContent({
        sceneType: scene,
        images,
        voiceNote: voiceNote || undefined,
      });
      setResult(apiResult);
      setLoadingStep(3);
    } catch (error) {
      console.log("API不可用，使用本地备用逻辑:", error);
      // 降级：返回本地生成的模拟结果
      const fallbackResult = generateFallbackContent(scene, images);
      setResult(fallbackResult);
      setLoadingStep(3);
    } finally {
      stopLoadingAnimation();
      // 短暂延迟展示完成状态
      setTimeout(() => setIsLoading(false), 800);
    }
  }, [images, scene, voiceNote, startLoadingAnimation, stopLoadingAnimation]);

  const handleGenerateVideo = useCallback(async () => {
    if (!result) return;

    setIsGeneratingVideo(true);
    try {
      const uploadedUris = await apiService.uploadImages(
        images.map((img) => ({
          uri: img.uri,
          fileName: img.fileName || `photo_${Date.now()}.jpg`,
        }))
      );
      const videoResult = await apiService.generateLocalVideo(uploadedUris);
      setVideoUri(videoResult.videoUrl);
      setShowVideoPreview(true);
    } catch (error) {
      console.log("视频生成失败:", error);
      Alert.alert("生成失败", "视频生成失败，请检查后端和FFmpeg后重试");
    } finally {
      setIsGeneratingVideo(false);
    }
  }, [images, result]);

  const handleSaveVideo = useCallback(async () => {
    if (!videoUri) {
      Alert.alert("暂无视频", "请先生成视频后再保存");
      return;
    }
    await saveToGallery(videoUri);
  }, [videoUri]);

  const handleReset = useCallback(async () => {
    await cleanupCache();
    setResult(null);
    setVideoUri(null);
    setShowVideoPreview(false);
    setImages([]);
    setVoiceNote("");
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.settingsBtn}
              onPress={() => setShowSettings(true)}
            >
              <Text style={styles.settingsIcon}>⚙️</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>店长AI助手</Text>
            <Text style={styles.headerSubtitle}>
              拍张菜品图，一键生成短视频和全平台文案
            </Text>
          </View>

          {/* 场景选择 */}
          <SceneSelector
            selected={scene}
            onSelect={setScene}
            disabled={isLoading}
          />

          {/* 图片选择 */}
          <ImagePickerGrid
            images={images}
            onImagesChange={setImages}
            disabled={isLoading}
          />

          {/* 语音备注输入 */}
          <View style={styles.voiceSection}>
            <Text style={styles.voiceTitle}>💬 补充说明（选填）</Text>
            <TextInput
              style={styles.voiceInput}
              placeholder="突出新鲜现做"
              placeholderTextColor="#CCC"
              value={voiceNote}
              onChangeText={setVoiceNote}
              multiline
              maxLength={200}
              editable={!isLoading}
            />
          </View>

          {/* 生成按钮 */}
          <TouchableOpacity
            style={[
              styles.generateBtn,
              (images.length === 0 || isLoading) && styles.generateBtnDisabled,
            ]}
            onPress={handleGenerate}
            disabled={images.length === 0 || isLoading}
            activeOpacity={0.8}
          >
            <Text style={styles.generateBtnText}>
              ✨ 一键生成推广内容
            </Text>
          </TouchableOpacity>

          {/* 结果展示 */}
          {result && (
            <>
              <ResultCard
                copy={result.copy}
                images={result.enhancedImages}
              />

              <VideoActionCard
                videoUri={videoUri}
                isGenerating={isGeneratingVideo}
                onGenerate={handleGenerateVideo}
                onPreview={() => setShowVideoPreview(true)}
                onSave={handleSaveVideo}
              />

              {/* 重置按钮 */}
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={handleReset}
                activeOpacity={0.7}
              >
                <Text style={styles.resetText}>重新生成</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>

        {/* Loading浮层 */}
        <LoadingOverlay visible={isLoading} currentStep={loadingStep} />

        {/* 视频预览 */}
        {videoUri && showVideoPreview && (
          <VideoPreview
            videoUri={videoUri}
            onClose={() => setShowVideoPreview(false)}
            onRegenerate={handleGenerateVideo}
          />
        )}

        {/* 设置弹窗 */}
        <SettingsModal
          visible={showSettings}
          onClose={() => setShowSettings(false)}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// 本地备用逻辑（30秒超时或网络异常时自动降级）
function generateFallbackContent(
  scene: SceneType,
  images: ImageAsset[]
): GenerateResponse {
  const imageCount = images.length;

  const fallbackCopy = {
    new_product: {
      douyinTitle: "🔥 新品首发！这味道绝了！",
      douyinScript: `终于等到这一天！我们的新品正式上市啦！🎉\n\n精选上等食材，匠心烹制，每一口都是惊喜。看到这诱人的色泽，你是不是已经流口水了？\n\n限时尝鲜价，错过等半年！赶紧来打卡吧～`,
      wechatMoment: `新品上市 | 匠心之作 ✨\n\n历时三个月研发，终于可以和大家见面了！\n精选食材，匠心烹制，每一口都是满满的诚意。\n\n📍地址：点击定位\n🕐营业时间：10:00-22:00\n📞预约热线：xxx-xxxx-xxxx\n\n#美食探店 #新品首发 #本地美食`,
      hashtags: ["美食探店", "新品首发", "本地美食", "吃货日常", "美食推荐"],
      posterText: "新品上市\n匠心烹制\n限时尝鲜",
    },
    promotion: {
      douyinTitle: "💥 限时特惠！错过等一年！",
      douyinScript: `家人们！这次活动力度真的前所未有！💥\n\n全场低至5折，买一送一，还有隐藏福利等你来解锁！\n\n限时3天，手慢无！赶紧@你的饭搭子冲！`,
      wechatMoment: `限时特惠 | 错过等一年 🔥\n\n全场低至5折！买一送一！\n限时3天，手慢无！\n\n📍地址：点击定位\n🕐活动时间：限时3天\n\n#限时优惠 #美食福利 #薅羊毛`,
      hashtags: ["限时优惠", "美食福利", "薅羊毛", "本地美食", "超值活动"],
      posterText: "限时特惠\n全场低至5折\n买一送一",
    },
    holiday: {
      douyinTitle: "🎊 节日特辑 | 团圆的味道",
      douyinScript: `节日就要到了，想好带家人去哪里吃了吗？🎊\n\n我们家特别推出节日套餐，温馨的环境，精致的菜品，最适合家庭聚餐！\n\n带上家人，来一场温暖的团圆饭吧～`,
      wechatMoment: `节日特辑 | 团圆的味道 🎊\n\n特别推出节日限定套餐\n温馨环境，精致菜品\n最适合家庭聚餐、朋友小聚\n\n📍地址：点击定位\n🕐营业时间：10:00-22:00\n\n#节日美食 #团圆饭 #家庭聚餐`,
      hashtags: ["节日美食", "团圆饭", "家庭聚餐", "美食推荐", "温馨餐厅"],
      posterText: "节日限定\n团圆套餐\n温馨呈现",
    },
  };

  return {
    taskId: `local_${Date.now()}`,
    analysis: {
      description: `本地分析模式：已上传${imageCount}张图片`,
      objects: ["美食", "菜品"],
      style: "餐饮/美食",
      colors: ["#FF6B35", "#FFD700"],
      quality: "good",
    },
    copy: fallbackCopy[scene],
    enhancedImages: images.map((img) => ({
      originalUri: img.uri,
      enhancedUri: img.uri,
      thumbnailUri: img.uri,
    })),
    isFallback: true,
  };
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FBF6F0",
  },
  flex: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 44,
  },
  header: {
    paddingTop: 42,
    paddingHorizontal: 20,
    paddingBottom: 18,
    alignItems: "center",
  },
  settingsBtn: {
    position: "absolute",
    right: 16,
    top: 40,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  settingsIcon: {
    fontSize: 18,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: "900",
    color: "#1E1B18",
    letterSpacing: 0,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#7C6F66",
    fontWeight: "600",
    marginTop: 8,
    lineHeight: 20,
    textAlign: "center",
  },
  voiceSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  voiceTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#2C2520",
    marginBottom: 8,
  },
  voiceInput: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#EFE4DA",
    padding: 14,
    fontSize: 15,
    color: "#2C2520",
    minHeight: 68,
    textAlignVertical: "top",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  generateBtn: {
    marginHorizontal: 16,
    marginTop: 24,
    backgroundColor: "#FF6B35",
    paddingVertical: 17,
    borderRadius: 18,
    alignItems: "center",
    shadowColor: "#FF6B35",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  generateBtnDisabled: {
    backgroundColor: "#D6CDC5",
    shadowOpacity: 0,
  },
  generateBtnText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  resetBtn: {
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 12,
    alignItems: "center",
  },
  resetText: {
    color: "#8A8078",
    fontSize: 14,
    fontWeight: "700",
  },
});
