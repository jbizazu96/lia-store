import {Pressable, StyleSheet} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors, FLOATING_SHADOW} from "@/theme";

/* Looks like a search box and opens the page where you type. */
export function SearchButton({title, onPress, floating}: {title: string; onPress: () => void; floating?: boolean}) {
  return (
    <Pressable
      accessibilityRole="search"
      accessibilityLabel={title}
      onPress={onPress}
      style={({pressed}) => [styles.search, floating && styles.floating, pressed && styles.pressed]}
    >
      <Icon name="search" color={colors.muted}/>
      <Text style={styles.text} numberOfLines={1}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  search: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    borderRadius: 25,
    backgroundColor: colors.surface,
  },
  floating: {boxShadow: FLOATING_SHADOW},
  pressed: {opacity: 0.6},
  text: {flexShrink: 1, fontSize: 16, color: colors.muted},
});
