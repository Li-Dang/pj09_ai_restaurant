import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { apiService } from "../services/api";
import { API_BASE_URL } from "../constants";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function SettingsModal({ visible, onClose }: Props) {
  const [url, setUrl] = useState(API_BASE_URL);
  const [testResult, setTestResult] = useState<"idle" | "testing" | "ok" | "fail">("idle");

  const handleTest = async () => {
    setTestResult("testing");
    apiService.setBaseUrl(url);
    const ok = await apiService.healthCheck();
    setTestResult(ok ? "ok" : "fail");
    if (!ok) {
      apiService.setBaseUrl(API_BASE_URL);
    }
  };

  const handleSave = () => {
    apiService.setBaseUrl(url);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.card}>
          <Text style={styles.title}>⚙️ 服务器设置</Text>

          <Text style={styles.label}>后端API地址</Text>
          <TextInput
            style={styles.input}
            value={url}
            onChangeText={(text) => {
              setUrl(text);
              setTestResult("idle");
            }}
            placeholder="http://192.168.1.100:8000"
            placeholderTextColor="#CCC"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.testBtn}
              onPress={handleTest}
              disabled={testResult === "testing"}
            >
              <Text style={styles.testBtnText}>
                {testResult === "testing"
                  ? "⏳ 测试中..."
                  : testResult === "ok"
                  ? "✅ 连接成功"
                  : testResult === "fail"
                  ? "❌ 连接失败"
                  : "🔍 测试连接"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          <Text style={styles.hint}>
            确保手机和服务器在同一WiFi网络下。{"\n"}
            默认端口：8000
          </Text>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveText}>保存</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: SCREEN_WIDTH * 0.85,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1A1A1A",
    marginBottom: 20,
    textAlign: "center",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#F8F9FA",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E8E8E8",
    padding: 12,
    fontSize: 15,
    color: "#333",
  },
  btnRow: {
    marginTop: 12,
  },
  testBtn: {
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#F0F0F0",
    alignItems: "center",
  },
  testBtnText: {
    fontSize: 14,
    color: "#666",
  },
  divider: {
    height: 1,
    backgroundColor: "#F0F0F0",
    marginVertical: 16,
  },
  hint: {
    fontSize: 12,
    color: "#999",
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 20,
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: "#F5F5F5",
    alignItems: "center",
  },
  cancelText: {
    fontSize: 16,
    color: "#666",
    fontWeight: "600",
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: "#FF6B35",
    alignItems: "center",
  },
  saveText: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
