import {Pressable, StyleSheet, View} from "react-native";
import {useFloating} from "@/components/FloatingBar";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors, FLOATING_SHADOW} from "@/theme";

interface QuantityStepperProps {
  /* What is being counted, for screen readers. */
  name: string;
  quantity: number;
  minimum: number;
  maximum: number;
  onChange: (quantity: number) => void;
}

export function QuantityStepper({name, quantity, minimum, maximum, onChange}: QuantityStepperProps) {
  const floating = useFloating();
  const removes = quantity === 1 && minimum === 0;
  const step = (label: string, icon: IconName, next: number, blocked: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${name}`}
      accessibilityState={{disabled: blocked}}
      disabled={blocked}
      onPress={() => onChange(next)}
      style={[styles.button, blocked && styles.blocked]}
    >
      <Icon name={icon} size={20} weight={2.5} color={colors.primary}/>
    </Pressable>
  );
  return (
    <View style={[styles.row, floating && styles.floating]}>
      {step(removes ? "Remove" : "One less", removes ? "trash" : "minus", quantity - 1, quantity <= minimum)}
      <Text accessibilityLabel={`Quantity ${quantity}`} style={styles.quantity}>{quantity}</Text>
      {step("One more", "plus", quantity + 1, quantity >= maximum)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: "row", alignItems: "center", gap: 6},
  floating: {
    padding: 4,
    borderRadius: 26,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    boxShadow: FLOATING_SHADOW,
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  blocked: {opacity: 0.4},
  quantity: {minWidth: 28, fontSize: 17, fontWeight: "700", color: colors.text, textAlign: "center"},
});
