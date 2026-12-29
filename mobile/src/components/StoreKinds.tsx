import type {StoreKind} from "@shared/config/storeKinds";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

export type StoreKindChoice = StoreKind | "all";

const KINDS: {value: StoreKindChoice; title: string; icon: IconName}[] = [
  {value: "all", title: "All", icon: "store"},
  {value: "restaurant", title: "Restaurants", icon: "utensils"},
  {value: "grocery", title: "Groceries", icon: "shopping-basket"},
];

/* Which stores to show, as three small buttons that fill the line. */
export function StoreKinds({value, onChange}: {value: StoreKindChoice; onChange: (value: StoreKindChoice) => void}) {
  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {KINDS.map((kind) => {
        const chosen = kind.value === value;
        return (
          <Pressable
            key={kind.value}
            accessibilityRole="radio"
            accessibilityLabel={kind.title}
            accessibilityState={{checked: chosen}}
            onPress={() => onChange(kind.value)}
            style={({pressed}) => [styles.tile, chosen && styles.chosen, pressed && styles.pressed]}
          >
            <Icon name={kind.icon} size={18} color={chosen ? "#ffffff" : colors.primary}/>
            <Text style={[styles.title, chosen && styles.chosenTitle]} numberOfLines={1}>{kind.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: "row", gap: 8},
  /* Longer words get more room. */
  tile: {
    flexGrow: 1,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: 22,
    backgroundColor: colors.fill,
  },
  chosen: {backgroundColor: colors.primary},
  pressed: {opacity: 0.6},
  title: {fontSize: 14, lineHeight: 18, fontWeight: "700", color: colors.text},
  chosenTitle: {color: "#ffffff"},
});
