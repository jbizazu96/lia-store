import {Pressable, StyleSheet, View} from "react-native";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

export function LinkRow({title, detail, icon, onPress}: {
  title: string;
  detail?: string;
  icon?: IconName;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      onPress={onPress}
      style={({pressed}) => [styles.row, pressed && styles.pressed]}
    >
      {icon ? <Icon name={icon} color={colors.primary}/> : null}
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {detail ? <Text style={styles.detail} numberOfLines={1}>{detail}</Text> : null}
      </View>
      <Icon name="chevron-right" size={20} color={colors.muted}/>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {opacity: 0.6},
  text: {flex: 1, gap: 2},
  detail: {fontSize: 14, color: colors.muted},
  title: {fontSize: 16, fontWeight: "600", color: colors.text},
});
