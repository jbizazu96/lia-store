import {useRef} from "react";
import {Pressable, StyleSheet, TextInput, View} from "react-native";
import type {FieldRef} from "@/components/Field";
import {Icon} from "@/components/Icon";
import {colors, FONT} from "@/theme";

interface SearchFieldProps {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  /* Search was pressed on the keyboard. */
  onSubmit?: () => void;
}

/* The search box inside a TopBar. */
export function SearchField({placeholder, value, onChange, onSubmit}: SearchFieldProps) {
  const input = useRef<FieldRef>(null);
  return (
    <View style={styles.box}>
      <Icon name="search" color={colors.muted}/>
      <TextInput
        ref={input}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
        maxLength={100}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={12}
          onPress={() => { onChange(""); input.current?.focus(); }}
        >
          <Icon name="close" size={20} color={colors.muted}/>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    gap: 10,
    borderRadius: 25,
    backgroundColor: colors.fill,
  },
  input: {flex: 1, minHeight: 50, fontFamily: FONT, fontSize: 16, color: colors.text},
});
