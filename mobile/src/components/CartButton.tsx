import {useRouter} from "expo-router";
import {RoundButton} from "@/components/RoundButton";
import {useCart} from "@/context/CartContext";
import {colors} from "@/theme";
import {itemCount} from "@/utils/cart";

export function CartButton() {
  const router = useRouter();
  const count = itemCount(useCart().items);
  return (
    <RoundButton
      icon="shopping-bag"
      label={count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart, empty"}
      count={count ? String(count) : ""}
      countColor={colors.accent}
      onPress={() => router.push("/cart")}
    />
  );
}
