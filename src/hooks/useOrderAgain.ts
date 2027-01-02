import {useState} from "react";
import {openCart} from "@/components/customer/cart/CartSide";
import {useCart} from "@/context/CartContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";

/** Puts what is still sold into the cart, and opens it. */
export function useOrderAgain(orderId: string) {
  const {items, repeatCompletedOrder} = useCart();
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState("");

  const start = async () => {
    setProblem("");
    if (items.length > 0 && !await confirm({title: "Replace your cart?", message: "The items in your cart now will be removed.", confirmLabel: "Order again", cancelLabel: "Keep my cart"})) return;
    setWorking(true);
    try {
      const {skippedProductNames} = await repeatCompletedOrder(orderId);
      showSuccess(skippedProductNames.length > 0 ? `Your cart is ready. Not available now: ${skippedProductNames.join(", ")}.` : "Your cart is ready.");
      openCart();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "We couldn't fill your cart. Please try again.");
    } finally {
      setWorking(false);
    }
  };
  return {working, problem, start};
}
