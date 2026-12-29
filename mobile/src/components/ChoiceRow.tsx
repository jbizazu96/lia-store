import {Pressable, StyleSheet, View} from "react-native";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

/* One line of a list where only one can be chosen. */
export function ChoiceRow({title, detail, icon, chosen, line, disabled, hint, onPress}: {
  title: string;
  detail?: string;
  icon?: IconName;
  chosen: boolean;
  /* A line above, between two rows. */
  line?: boolean;
  disabled?: boolean;
  /* Read aloud, when pressing does more than choose. */
  hint?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      accessibilityHint={hint}
      accessibilityState={{checked: chosen, disabled}}
      disabled={disabled}
      onPress={onPress}
      style={({pressed}) => [
        styles.row, line && styles.line, chosen && styles.chosen, (pressed || disabled) && styles.faded,
      ]}
    >
      {icon ? <Icon name={icon} size={21} color={chosen ? colors.primary : colors.muted}/> : null}
      <View style={styles.words}>
        <Text style={[styles.title, chosen && styles.chosenTitle]}>{title}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <View style={[styles.circle, chosen && styles.full]}>
        {chosen ? <Icon name="check" size={14} weight={3.5} color="#ffffff"/> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {minHeight: 54, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 8},
  line: {borderTopWidth: 1, borderTopColor: colors.border},
  chosen: {backgroundColor: colors.primarySoft},
  faded: {opacity: 0.6},
  words: {flex: 1, gap: 1},
  title: {fontSize: 16, lineHeight: 21, fontWeight: "600", color: colors.text},
  chosenTitle: {color: colors.primary},
  detail: {fontSize: 14, lineHeight: 19, color: colors.muted},
  circle: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
  },
  full: {borderColor: colors.primary, backgroundColor: colors.primary},
});
