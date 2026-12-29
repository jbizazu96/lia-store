import {createContext, use, type ReactNode} from "react";
import {StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {useCart} from "@/context/CartContext";
import {GUTTER} from "@/theme";

const FloatingContext = createContext(false);

/* True for anything inside a FloatingBar, so it can look right over a page. */
export const useFloating = () => use(FloatingContext);

/*
 * Buttons that float over the bottom of a page. There is no bar behind
 * them: the page shows through and scrolls underneath. Leave space for
 * them at the end of the page, so its last line can be reached.
 */
export function FloatingBar({children, onHeight}: {children: ReactNode; onHeight?: (height: number) => void}) {
  const insets = useSafeAreaInsets();
  return (
    <FloatingContext value={true}>
      <View
        pointerEvents="box-none"
        onLayout={({nativeEvent}) => onHeight?.(nativeEvent.layout.height)}
        style={[styles.bar, {paddingBottom: insets.bottom + 10}]}
      >
        {children}
      </View>
    </FloatingContext>
  );
}

/* The space to leave at the end of a list that has CartBar over it. */
export function useCartBarSpace(): number {
  const insets = useSafeAreaInsets();
  const {items} = useCart();
  return insets.bottom + 24 + (items.length ? 62 : 0);
}

const styles = StyleSheet.create({
  bar: {position: "absolute", left: 0, right: 0, bottom: 0, gap: 10, paddingHorizontal: GUTTER},
});
