import {StyleSheet, View} from "react-native";
import {ChoiceRow} from "@/components/ChoiceRow";
import type {IconName} from "@/components/Icon";
import {colors} from "@/theme";

/* Pick one from a list where each choice has a picture and its own line. */
export function ChoiceRows<T extends string>({options, icons, value, onChange}: {
  options: readonly (readonly [value: T, title: string])[];
  icons: Record<T, IconName>;
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" style={styles.list}>
      {options.map(([option, title], index) => (
        <ChoiceRow
          key={option}
          title={title}
          icon={icons[option]}
          chosen={option === value}
          line={index > 0}
          onPress={() => onChange(option)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {overflow: "hidden", borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface},
});
