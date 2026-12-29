import {StyleSheet, Switch, View} from "react-native";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

interface SwitchRowProps {
  title: string;
  detail: string;
  value: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}

export function SwitchRow({title, detail, value, disabled, onChange}: SwitchRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <Switch
        accessibilityLabel={title}
        accessibilityHint={detail}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{true: colors.primary, false: colors.border}}
        thumbColor="#ffffff"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12},
  text: {flex: 1, gap: 2},
  title: {fontSize: 16, fontWeight: "600", color: colors.text},
  detail: {fontSize: 14, lineHeight: 19, color: colors.muted},
});
