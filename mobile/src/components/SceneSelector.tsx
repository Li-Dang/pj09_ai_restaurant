import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { SceneType, SceneConfig } from "../types";
import { SCENES } from "../constants";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const BUTTON_WIDTH = (SCREEN_WIDTH - 64) / 3;

interface Props {
  selected: SceneType;
  onSelect: (scene: SceneType) => void;
  disabled?: boolean;
}

export function SceneSelector({ selected, onSelect, disabled }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>选择营销场景</Text>
        <Text style={styles.caption}>决定文案语气</Text>
      </View>
      <View style={styles.row}>
        {SCENES.map((scene) => (
          <TouchableOpacity
            key={scene.key}
            style={[
              styles.button,
              {
                backgroundColor:
                  selected === scene.key ? scene.color : "#FFFFFF",
                borderColor:
                  selected === scene.key ? "transparent" : "#E0E0E0",
              },
            ]}
            onPress={() => onSelect(scene.key)}
            disabled={disabled}
            activeOpacity={0.7}
          >
            <Text style={styles.icon}>{scene.icon}</Text>
            <Text
              style={[
                styles.label,
                { color: selected === scene.key ? "#FFFFFF" : "#333333" },
              ]}
            >
              {scene.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: "#2C2520",
  },
  caption: {
    fontSize: 12,
    color: "#9A8D82",
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
  button: {
    width: BUTTON_WIDTH,
    height: 82,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  icon: {
    fontSize: 24,
    marginBottom: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
});
