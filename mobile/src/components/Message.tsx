import {StyleSheet, View} from "react-native";
import {useFloating} from "@/components/FloatingBar";
import {Text} from "@/components/Text";
import {colors, FLOATING_SHADOW} from "@/theme";

/* An error (default) or a success message inside a form. */
export function Message({text, success}: {text: string; success?: boolean}) {
  const floating = useFloating();
  if (!text) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.box, success && styles.successBox, floating && styles.floating]}
    >
      <Text style={[styles.text, success && styles.successText]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {padding: 12, borderRadius: 12, backgroundColor: colors.redSoft},
  floating: {boxShadow: FLOATING_SHADOW},
  successBox: {backgroundColor: colors.greenSoft},
  text: {fontSize: 14, lineHeight: 20, color: colors.red},
  successText: {color: colors.green},
});
