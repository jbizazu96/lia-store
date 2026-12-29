import {Pressable, StyleSheet} from "react-native";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

interface ChipProps {
  title: string;
  selected?: boolean;
  onPress: () => void;
}

export function Chip({title, selected, onPress}: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{selected: Boolean(selected)}}
      hitSlop={6}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.text, selected && styles.selectedText]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: {borderColor: colors.primary, backgroundColor: colors.primary},
  text: {fontSize: 14, fontWeight: "600", color: colors.text},
  selectedText: {color: "#ffffff"},
});
