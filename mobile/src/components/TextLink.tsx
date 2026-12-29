import {Pressable, StyleSheet} from "react-native";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

export function TextLink({title, onPress}: {title: string; onPress: () => void}) {
  return (
    <Pressable accessibilityRole="link" hitSlop={8} onPress={onPress} style={styles.link}>
      <Text style={styles.text}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {minHeight: 32, alignSelf: "center", justifyContent: "center"},
  text: {fontSize: 15, fontWeight: "600", color: colors.primary, textAlign: "center"},
});
