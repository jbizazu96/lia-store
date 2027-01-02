import {CartCard} from "@/components/customer/cart/CartCard";

export default function CartPage() {
  return (
    <div className="mx-auto max-w-xl px-4 pt-5 md:pt-8">
      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-[32px] md:leading-10">Cart</h1>
      <CartCard />
    </div>
  );
}
