import {formatMoney} from "@shared/utils/formatMoney";
import {useRouter} from "expo-router";
import {Button} from "@/components/Button";
import {FloatingBar} from "@/components/FloatingBar";
import {useCart} from "@/context/CartContext";
import {itemCount, subtotalCents} from "@/utils/cart";

/*
 * The way to the cart while shopping. Hidden while the cart is empty. End
 * the page under it with useCartBarSpace().
 */
export function CartBar() {
  const router = useRouter();
  const {items} = useCart();
  if (items.length === 0) return null;
  return (
    <FloatingBar>
      <Button
        title={`View cart (${itemCount(items)}) · ${formatMoney(subtotalCents(items) / 100)}`}
        onPress={() => router.push("/cart")}
      />
    </FloatingBar>
  );
}
