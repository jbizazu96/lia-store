"use client";

import {createContext, useContext, useEffect, useRef, type ComponentProps} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {AnimatePresence, motion, useReducedMotion} from "framer-motion";
import {X} from "lucide-react";
import {CartCard} from "@/components/customer/cart/CartCard";
import {useDialogKeys} from "@/hooks/useDialogKeys";

/* True around the pages that can show the cart at their side. */
export const HasCartSide = createContext(false);

const address = (open: boolean) => {
  const query = new URLSearchParams(window.location.search);
  if (open) query.set("cart", "open");
  else query.delete("cart");
  return `${window.location.pathname}${query.size ? `?${query}` : ""}`;
};

/** Shows the cart over this page. It is in the address, so Back closes it. */
export function openCart(): void {
  if (new URLSearchParams(window.location.search).get("cart") === "open") return;
  window.history.pushState({openedCart: true}, "", address(true));
}

function closeCart(): void {
  if (window.history.state?.openedCart) window.history.back();
  else window.history.replaceState(null, "", address(false));
}

/** A link to the cart. Elsewhere, and in a new tab, `/cart` leads to the cart's store with the cart open. */
export function CartLink(props: Omit<ComponentProps<typeof Link>, "href" | "onClick">) {
  const here = useContext(HasCartSide);
  return (
    <Link
      {...props}
      href="/cart"
      onClick={(event) => {
        if (!here || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openCart();
      }}
    />
  );
}

function Panel() {
  const panel = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  useDialogKeys(panel, closeCart);

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  const away = still ? {opacity: 0} : {x: "100%"};
  /* Below the pop-ups it can open, such as the address. */
  return (
    <div className="fixed inset-0 z-[80] flex justify-end overflow-hidden">
      <motion.div aria-hidden="true" onClick={closeCart} initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} className="absolute inset-0 bg-slate-950/40" />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        tabIndex={-1}
        initial={away}
        animate={still ? {opacity: 1} : {x: 0}}
        exit={away}
        transition={{duration: 0.25, ease: "easeOut"}}
        className="relative flex h-dvh w-full flex-col overflow-y-auto bg-white pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-slate-900 shadow-2xl outline-none sm:max-w-[440px]"
      >
        <button type="button" onClick={closeCart} aria-label="Close the cart" className="ml-3 mt-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full outline-none transition hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-orange-600"><X className="h-6 w-6" /></button>
        <CartCard className="flex-1 sm:min-h-0" />
      </motion.div>
    </div>
  );
}

/** The cart at the side of the page, once it is opened. */
export function CartSide() {
  const open = useSearchParams().get("cart") === "open";
  return <AnimatePresence>{open && <Panel />}</AnimatePresence>;
}
