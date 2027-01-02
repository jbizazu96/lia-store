"use client";

import type {ComponentProps} from "react";
import {CartCard} from "@/components/customer/cart/CartCard";
import {openSide, SideLink, SidePanel} from "@/components/customer/ui/SidePanel";

/** Shows the cart over this page. */
export const openCart = () => openSide("cart");

/** A link to the cart. Elsewhere, and in a new tab, `/cart` leads to the cart's store with the cart open. */
export const CartLink = (props: Omit<ComponentProps<typeof SideLink>, "side">) => <SideLink side="cart" {...props} />;

/** The cart at the side of the page, once it is opened. */
export const CartSide = () => <SidePanel side="cart" label="Your cart" closeLabel="Close the cart"><CartCard className="flex-1 sm:min-h-0" /></SidePanel>;
