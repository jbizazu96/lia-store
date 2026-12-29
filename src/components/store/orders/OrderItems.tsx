import Image from "next/image";
import {orderLineTotal} from "@/services/product/lineTotal";
import {Package} from "lucide-react";
import type {StoreWording} from "@/config/storeWording";
import type {OrderItem} from "@/types/order";
import {formatMoney} from "@/utils/formatMoney";
import {formatProductName} from "@/utils/productDisplay";

interface OrderItemsProps {
  items: OrderItem[];
  wording: Pick<StoreWording, "item" | "items">;
}

export function OrderItems({items, wording}: OrderItemsProps) {
  const unitCount = items.reduce((total, item) => total + Math.max(0, item.quantity || 0), 0);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900">Items</h3>
        <p className="text-sm text-slate-500">
          {items.length} {items.length === 1 ? wording.item : wording.items} · {unitCount} unit{unitCount === 1 ? "" : "s"}
        </p>
      </div>
      <ul className="mt-3 divide-y divide-slate-100">
        {items.map((item, index) => {
          const name = formatProductName(item.name || "Unnamed Item");
          const quantity = item.quantity || 1;

          return (
            <li key={item.lineId ?? `${item.id}-${index}`} className="flex items-start gap-3 py-4 last:pb-0 sm:gap-4 print:break-inside-avoid">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                {item.imageUrl ? (
                  <Image src={item.imageUrl} alt="" fill sizes="64px" className="object-contain p-1" />
                ) : (
                  <Package aria-hidden="true" className="absolute inset-0 m-auto h-6 w-6 text-slate-300" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-slate-900">
                  <span className={`mr-2 inline-block rounded-md px-1.5 text-sm font-bold tabular-nums ${quantity > 1 ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-700"}`}>{quantity}×</span>
                  {name}
                </p>
                {item.choices && item.choices.length > 0 && (
                  <ul className="mt-1 text-sm text-slate-600">
                    {item.choices.map((choice, choiceIndex) => (
                      <li key={`${choice.name}-${choiceIndex}`}>{choice.name}{choice.price > 0 ? ` (+${formatMoney(choice.price)})` : ""}</li>
                    ))}
                  </ul>
                )}
                {item.specialInstructions && (
                  <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    <span className="font-semibold">Customer note:</span> {item.specialInstructions}
                  </p>
                )}
                <p className="mt-1 text-sm tabular-nums text-slate-500">{formatMoney(item.price || 0)} each{item.freeQuantity ? ` · ${item.freeQuantity} free` : ""}</p>
              </div>
              <p className="shrink-0 font-semibold tabular-nums text-slate-900">{formatMoney(orderLineTotal(item))}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
