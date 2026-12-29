import {Pressable, StyleSheet, type StyleProp, type ViewStyle} from "react-native";
import {Icon} from "@/components/Icon";
import {useFavorites} from "@/context/FavoritesContext";
import {colors} from "@/theme";

/* A heart that saves the store. It sits on a corner of the store's picture. */
export function FavoriteButton({storeId, storeName, style}: {
  storeId: string;
  storeName: string;
  style?: StyleProp<ViewStyle>;
}) {
  const {storeIds, toggle} = useFavorites();
  const saved = storeIds.includes(storeId);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Save ${storeName}`}
      accessibilityState={{selected: saved}}
      onPress={() => toggle(storeId)}
      style={({pressed}) => [styles.button, style, pressed && styles.pressed]}
    >
      <Icon name="heart" filled={saved} color={saved ? colors.primary : colors.text}/>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: colors.surface,
  },
  pressed: {opacity: 0.6},
});
