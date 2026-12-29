import {Pressable, StyleSheet, View} from "react-native";
import {Text} from "@/components/Text";
import {colors, GUTTER, type} from "@/theme";

interface HeadingProps {
  title: string;
  /* What the link on the right says, such as "See all". */
  action?: string;
  onPress?: () => void;
}

/* The title above a part of a page. */
export function Heading({title, action, onPress}: HeadingProps) {
  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>{title}</Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${action}, ${title}`}
          hitSlop={{left: 12, right: 12}}
          onPress={onPress}
          style={({pressed}) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={styles.actionText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {minHeight: 44, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: GUTTER},
  title: {...type.heading, flex: 1},
  action: {minHeight: 44, justifyContent: "center"},
  pressed: {opacity: 0.6},
  actionText: {fontSize: 15, fontWeight: "700", color: colors.primary},
});
