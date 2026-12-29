import {ActivityIndicator, Pressable, StyleSheet} from "react-native";
import {useFloating} from "@/components/FloatingBar";
import {Text} from "@/components/Text";
import {colors, FLOATING_SHADOW} from "@/theme";

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  secondary?: boolean;
  /* For something that can't be undone. */
  danger?: boolean;
}

/* Inside a FloatingBar it is slightly see-through, with a shadow. */
export function Button({title, onPress, loading, disabled, secondary, danger}: ButtonProps) {
  const floating = useFloating();
  const blocked = Boolean(disabled || loading);
  const dark = secondary || (disabled && !loading);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{disabled: blocked, busy: Boolean(loading)}}
      disabled={blocked}
      onPress={onPress}
      style={({pressed}) => [
        styles.button,
        dark && styles.soft,
        floating && (dark ? styles.floatingSoft : styles.floating),
        danger && styles.danger,
        pressed && styles.pressed,
      ]}
    >
      {loading
        ? <ActivityIndicator color={secondary ? colors.primary : "#ffffff"}/>
        : <Text style={[styles.label, dark && styles.softLabel]}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bright,
  },
  soft: {backgroundColor: colors.primarySoft},
  floating: {backgroundColor: "rgba(245, 74, 0, 0.9)", boxShadow: FLOATING_SHADOW},
  floatingSoft: {backgroundColor: "rgba(255, 236, 222, 0.9)", boxShadow: FLOATING_SHADOW},
  danger: {backgroundColor: colors.red},
  pressed: {opacity: 0.7},
  label: {color: "#ffffff", fontSize: 17, fontWeight: "700", textAlign: "center"},
  softLabel: {color: colors.primary},
});
