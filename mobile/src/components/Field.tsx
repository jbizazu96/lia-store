import {useState, type ComponentRef, type Ref} from "react";
import {Pressable, StyleSheet, TextInput, View, type TextInputProps} from "react-native";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors, FONT} from "@/theme";

export type FieldRef = ComponentRef<typeof TextInput>;

interface FieldProps extends Omit<TextInputProps, "style" | "secureTextEntry"> {
  label: string;
  hint?: string;
  password?: boolean;
  icon?: IconName;
  ref?: Ref<FieldRef>;
}

export function Field({label, hint, password, icon = password ? "lock" : undefined, ref, ...input}: FieldProps) {
  const [shown, setShown] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, input.editable === false && styles.locked]}>
        {icon ? <Icon name={icon} size={20} color={colors.muted}/> : null}
        <TextInput
          {...input}
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={hint}
          placeholderTextColor={colors.muted}
          secureTextEntry={Boolean(password) && !shown}
          style={[styles.input, input.multiline && styles.multiline, input.editable === false && styles.lockedText]}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${shown ? "Hide" : "Show"} ${label.toLowerCase()}`}
            hitSlop={12}
            onPress={() => setShown(!shown)}
          >
            <Text style={styles.toggle}>{shown ? "Hide" : "Show"}</Text>
          </Pressable>
        ) : null}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export const emailFieldProps = {
  label: "Email",
  icon: "mail",
  placeholder: "you@example.com",
  autoCapitalize: "none",
  autoCorrect: false,
  autoComplete: "email",
  keyboardType: "email-address",
  textContentType: "username",
} as const;

const styles = StyleSheet.create({
  field: {gap: 6},
  label: {fontSize: 14, fontWeight: "600", color: colors.text},
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  locked: {backgroundColor: colors.fill},
  lockedText: {color: colors.muted},
  input: {flex: 1, minHeight: 52, fontFamily: FONT, fontSize: 16, color: colors.text},
  multiline: {minHeight: 120, paddingVertical: 12, textAlignVertical: "top"},
  toggle: {fontSize: 14, fontWeight: "600", color: colors.primary},
  hint: {fontSize: 13, lineHeight: 18, color: colors.muted},
});
