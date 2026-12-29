import {useState} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {InfoSheet} from "@/components/InfoSheet";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

interface SummaryRowProps {
  label: string;
  value: string;
  strong?: boolean;
  /* The usual price, crossed out before today's. */
  before?: string;
  /* What this price is for. The line then opens it. */
  info?: string;
}

/* One line of an order's prices. */
export function SummaryRow({label, value, strong, before, info}: SummaryRowProps) {
  const [open, setOpen] = useState(false);
  const words = `${label}: ${value}${before ? `, was ${before}` : ""}`;
  const line = (
    <>
      <View style={styles.label}>
        <Text style={[styles.text, strong && styles.strong]}>{label}</Text>
        {info ? <Icon name="info" size={17} color={colors.muted}/> : null}
      </View>
      {before ? <Text style={[styles.text, styles.before]}>{before}</Text> : null}
      <Text style={[styles.text, strong && styles.strong]}>{value}</Text>
    </>
  );
  if (!info) return <View accessible accessibilityLabel={words} style={styles.row}>{line}</View>;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={words}
        accessibilityHint="Explains this price"
        hitSlop={{top: 6, bottom: 6}}
        onPress={() => setOpen(true)}
        style={({pressed}) => [styles.row, pressed && styles.pressed]}
      >
        {line}
      </Pressable>
      <InfoSheet open={open} title={label} onClose={() => setOpen(false)}>
        <SummaryRow label="On this order" value={value} before={before} strong/>
        <Text style={styles.info}>{info}</Text>
      </InfoSheet>
    </>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: "row", gap: 8},
  pressed: {opacity: 0.6},
  label: {flex: 1, flexDirection: "row", alignItems: "center", gap: 6},
  text: {fontSize: 15, lineHeight: 21, color: colors.text},
  strong: {fontSize: 18, lineHeight: 24, fontWeight: "800"},
  before: {color: colors.muted, textDecorationLine: "line-through"},
  info: {fontSize: 16, lineHeight: 23, color: colors.muted},
});
