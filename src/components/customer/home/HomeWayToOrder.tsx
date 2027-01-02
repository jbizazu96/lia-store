"use client";

import {FulfillmentSwitch} from "@/components/customer/cart/CartCard";
import {useCart} from "@/context/CartContext";
import {useWayToOrder} from "@/hooks/useWayToOrder";

/** Delivery or pickup for the stores on Home, and for the cart. */
export function HomeWayToOrder({className}: {className: string}) {
  const {setFulfillmentType} = useCart();
  const [way, setWay] = useWayToOrder();
  return (
    <FulfillmentSwitch
      chosen={way}
      onChoose={(next) => {
        setWay(next);
        setFulfillmentType(next);
      }}
      mayDeliver
      mayPickUp
      className={className}
    />
  );
}
