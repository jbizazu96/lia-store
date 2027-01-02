import {Pressable, StyleSheet, View} from "react-native";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

/* A switch between two or three ways to see the same thing. */
export function Segments<Value extends string>({label, options, value, onChange}: {
  label: string;
  options: {value: Value; title: string}[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.track}>
      {options.map((option) => {
        const chosen = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{checked: chosen}}
            onPress={() => onChange(option.value)}
            style={[styles.option, chosen && styles.chosen]}
          >
            <Text style={[styles.title, chosen && styles.chosenTitle]}>{option.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {flexDirection: "row", padding: 4, borderRadius: 24, backgroundColor: colors.fill},
  option: {flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 20, borderWidth: 1, borderColor: "transparent"},
  chosen: {backgroundColor: colors.surface, borderColor: colors.border},
  title: {fontSize: 15, lineHeight: 20, fontWeight: "600", color: colors.muted},
  chosenTitle: {fontWeight: "700", color: colors.text},
});
