import type {ReactNode} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

interface SectionProps {
  title: string;
  icon?: IconName;
  /* A link beside the title, such as "Change". */
  action?: string;
  onAction?: () => void;
  /* Above the title, up to the edges of the box. */
  picture?: ReactNode;
  children?: ReactNode;
}

/* A titled box that groups one part of a long page. */
export function Section({title, icon, action, onAction, picture, children}: SectionProps) {
  return (
    <View style={styles.section}>
      {picture ? <View style={styles.picture}>{picture}</View> : null}
      <View style={styles.top}>
        {icon ? <Icon name={icon} size={20} color={colors.primary}/> : null}
        <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${action}, ${title}`}
            hitSlop={12}
            onPress={onAction}
            style={({pressed}) => pressed && styles.pressed}
          >
            <Text style={styles.action}>{action}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    overflow: "hidden",
    gap: 12,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  picture: {marginTop: -16, marginHorizontal: -16},
  top: {flexDirection: "row", alignItems: "center", gap: 9},
  heading: {flex: 1, fontSize: 18, lineHeight: 23, letterSpacing: -0.2, fontWeight: "800", color: colors.text},
  action: {fontSize: 15, fontWeight: "700", color: colors.primary},
  pressed: {opacity: 0.6},
});
