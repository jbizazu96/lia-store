import {toggleMenuChoice, type MenuSelections} from "@shared/product/menuSelections";
import {optionGroupRule, type MenuOptionGroup} from "@shared/types/optionGroup";
import {formatMoney} from "@shared/utils/formatMoney";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

interface MenuOptionsProps {
  groups: MenuOptionGroup[];
  selections: MenuSelections;
  onChange: (selections: MenuSelections) => void;
}

/* A restaurant's questions about one dish, such as "Choose your protein". */
export function MenuOptions({groups, selections, onChange}: MenuOptionsProps) {
  return groups.map((group) => {
    const picked = selections[group.id] ?? [];
    const single = group.maxSelections === 1;
    const full = !single && picked.length >= group.maxSelections;
    const done = picked.length >= group.minSelections;
    return (
      <View key={group.id} style={styles.group}>
        <Text accessibilityRole="header" style={styles.name}>{group.name}</Text>
        <Text style={[styles.rule, !done && styles.missing]}>{optionGroupRule(group)}</Text>
        {group.choices.map((choice) => {
          const checked = picked.includes(choice.id);
          /* A required single pick can be swapped but not cleared. */
          const locked = single && checked && group.minSelections > 0;
          const blocked = !choice.available || (full && !checked);
          return (
            <Pressable
              key={choice.id}
              accessibilityRole={single ? "radio" : "checkbox"}
              accessibilityState={{checked, disabled: blocked}}
              disabled={blocked || locked}
              onPress={() => onChange(toggleMenuChoice(group, selections, choice.id))}
              style={[styles.choice, blocked && styles.blocked]}
            >
              <View style={[styles.mark, single && styles.round, checked && styles.checked]}>
                {checked ? <Icon name="check" size={14} weight={3.5} color="#ffffff"/> : null}
              </View>
              <Text style={[styles.choiceName, !choice.available && styles.soldOut]}>{choice.name}</Text>
              <Text style={styles.price}>
                {!choice.available ? "Sold out" : choice.price > 0 ? `+${formatMoney(choice.price)}` : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  });
}

const styles = StyleSheet.create({
  group: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  name: {fontSize: 17, fontWeight: "800", color: colors.text},
  rule: {marginTop: 2, marginBottom: 6, fontSize: 13, fontWeight: "600", color: colors.muted},
  missing: {color: colors.primary},
  choice: {minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12},
  blocked: {opacity: 0.45},
  mark: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  round: {borderRadius: 12},
  checked: {borderColor: colors.primary, backgroundColor: colors.primary},
  choiceName: {flex: 1, fontSize: 15, fontWeight: "600", color: colors.text},
  soldOut: {textDecorationLine: "line-through"},
  price: {fontSize: 14, fontWeight: "600", color: colors.muted},
});
