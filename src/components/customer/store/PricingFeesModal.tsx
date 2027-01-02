"use client";

import {AnimatePresence} from "framer-motion";
import {Dialog, mainButton} from "@/components/customer/ui/Dialog";
import type {MarketplacePricingPolicy} from "@/services/pricing/marketplacePricingClientService";

interface PricingFeesModalProps {
  open: boolean;
  onClose: () => void;
  deliveryFee: number;
  /* False while there is no address, so no fee to name. */
  known: boolean;
  policy: MarketplacePricingPolicy | null;
}

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

/** What an order costs besides the items, in plain words. */
export function PricingFeesModal({open, onClose, deliveryFee, known, policy}: PricingFeesModalProps) {
  const parts = [
    ["Item prices", "Stores set the prices shown in LIA. They may differ from the prices in the physical store and can change before checkout."],
    ["Delivery fee", `Based on the driving distance to your address.${known ? ` From this store it is ${deliveryFee === 0 ? "free" : `$${deliveryFee.toFixed(2)}`}.` : ""}${policy ? ` Delivery is free for orders of ${money(policy.freeDeliveryMinimumCents)} or more.` : ""} Pickup has no delivery fee.`],
    ["Service fee", "Supports ordering, payment processing and customer service. It is a share of your items' price, shown at checkout."],
    ["Taxes and tip", "Taxes are calculated at checkout. Tips for the driver are optional. You see the final total before you pay."],
  ];
  return (
    <AnimatePresence>
      {open && (
        <Dialog title="Pricing and fees" onClose={onClose} buttons={<button type="button" onClick={onClose} className={mainButton}>Got it</button>}>
          <dl className="mt-4 space-y-4 text-[15px] leading-6">
            {parts.map(([title, text]) => <div key={title}><dt className="font-semibold">{title}</dt><dd className="mt-0.5 text-slate-600">{text}</dd></div>)}
          </dl>
        </Dialog>
      )}
    </AnimatePresence>
  );
}
