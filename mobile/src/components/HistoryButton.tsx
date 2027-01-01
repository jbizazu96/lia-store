import {useRouter} from "expo-router";
import {Pressable, StyleSheet} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

/* Opens the questions LIA has finished. */
export function HistoryButton() {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Support history"
      hitSlop={4}
      onPress={() => router.push("/support-history")}
      style={({pressed}) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name="history" size={18} color={colors.primary}/>
      <Text style={styles.text}>History</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
  },
  pressed: {opacity: 0.6},
  text: {fontSize: 14, fontWeight: "700", color: colors.primary},
});
