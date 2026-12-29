import {Pressable, StyleSheet, View} from "react-native";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors, type} from "@/theme";

export interface MenuItem {
  icon: IconName;
  title: string;
  /* What the customer finds there, in a few words. */
  detail: string;
  /* A count that needs attention, such as unread notifications. */
  badge?: string;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

/* A titled card of places to go. */
export function Menu({title, items}: {title: string; items: MenuItem[]}) {
  return (
    <View style={styles.menu}>
      <Text accessibilityRole="header" style={type.heading}>{title}</Text>
      <View style={styles.card}>
        {items.map(({icon, title: name, detail, badge, danger, disabled, onPress}, index) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={[name, badge, detail].filter(Boolean).join(", ")}
            accessibilityState={{disabled: Boolean(disabled)}}
            disabled={disabled}
            onPress={onPress}
            style={({pressed}) => [styles.row, index > 0 && styles.line, (pressed || disabled) && styles.pressed]}
          >
            <View style={[styles.circle, danger && styles.redCircle]}>
              <Icon name={icon} size={21} color={danger ? colors.red : colors.primary}/>
            </View>
            <View style={styles.words}>
              <Text style={[styles.name, danger && styles.red]}>{name}</Text>
              <Text style={styles.detail} numberOfLines={2}>{detail}</Text>
            </View>
            {badge ? <Text style={styles.badge}>{badge}</Text> : null}
            <Icon name="chevron-right" size={20} color={colors.muted}/>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  menu: {gap: 10},
  card: {overflow: "hidden", borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface},
  row: {minHeight: 68, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 11},
  line: {borderTopWidth: 1, borderTopColor: colors.border},
  pressed: {opacity: 0.6},
  circle: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
    backgroundColor: colors.primarySoft,
  },
  redCircle: {backgroundColor: colors.redSoft},
  words: {flex: 1, gap: 1},
  name: {fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.text},
  red: {color: colors.red},
  detail: {fontSize: 14, lineHeight: 19, color: colors.muted},
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 11,
    overflow: "hidden",
    fontSize: 13,
    fontWeight: "700",
    color: "#ffffff",
    backgroundColor: colors.red,
  },
});
