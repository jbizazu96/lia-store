"use client";

import {freeQuantity, lineTotalCents, usualLineTotalCents} from "@/services/product/lineTotal";
import {useState} from "react";
import {AnimatePresence} from "framer-motion";
import {CartLineChoices} from "@/components/customer/cart/CartLineChoices";
import Image from "next/image";
import {Info, Store} from "lucide-react";
import {
  ProductPrice,
} from "@/components/ui/ProductPrice";
import {
  formatProductName,
} from "@/utils/productDisplay";
import {
  FeeInfoSheet,
  type FeeInfoType,
} from "@/components/customer/cart/FeeInfoSheet";
import type {
  CheckoutItem,
  CheckoutTotals,
} from "@/app/checkout/types";
import type {FulfillmentType} from "@/types/fulfillment";

interface OrderSummaryProps {
  items: CheckoutItem[];
  totals: CheckoutTotals;
  storeName?: string;
  storeAddress?: string;
  fulfillmentType: FulfillmentType;
  taxEstimateLoading?: boolean;
  taxEstimateError?: string | null;
}

export function OrderSummary({
  items,
  totals,
  storeName,
  storeAddress,
  fulfillmentType,
  taxEstimateLoading = false,
  taxEstimateError = null,
}: OrderSummaryProps) {
  const [feeInfoType, setFeeInfoType] = useState<FeeInfoType | null>(null);
  const hasFreeDelivery =
    totals.deliveryFee === 0 && totals.originalDeliveryFee > 0;
  const estimatedTotalBeforeTip = Math.max(0, totals.total - totals.tip);

  return (
    <>
      <h2 className="px-1 pt-1 text-base font-extrabold text-gray-900">Cart Summary</h2>
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-transparent p-5">
      {/* Store Info */}
      {storeName && (
        <div className="flex items-start gap-2 mb-3 pb-2 border-b border-gray-100">
          <Store className="w-4 h-4 text-orange-500 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-gray-800">{storeName}</p>
            {storeAddress && (
              <p className="text-xs text-gray-400">{storeAddress}</p>
            )}
          </div>
        </div>
      )}

      {/* Items */}
      <div className="space-y-3 max-h-60 overflow-y-auto">
        {items.map((item) => {
          const productName =
            formatProductName(item.name);
          return (
            <div key={item.lineId || item.id} className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-0">
              <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-white border border-gray-100">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={productName}
                    fill
                    sizes="48px"
                    className="object-contain p-1"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-lg">🛒</span>
                  </div>
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <p className="font-sans text-sm font-semibold text-gray-900 truncate">
                  {productName}
                </p>
                <CartLineChoices
                  choices={item.choices}
                  specialInstructions={item.specialInstructions}
                />
                <p className="text-xs text-gray-500">Qty: {item.quantity}{freeQuantity(item) > 0 ? ` · ${freeQuantity(item)} free` : ""}</p>
              </div>
              
              <div className="text-right">
                {usualLineTotalCents(item) > lineTotalCents(item) && (
                    <p className="mb-0.5 text-xs text-gray-400 line-through">
                      ${(usualLineTotalCents(item) / 100).toFixed(2)}
                    </p>
                  )}
                <ProductPrice
                  price={lineTotalCents(item) / 100}
                  className="text-gray-900"
                />
              </div>
            </div>
          );
        })}
      </div>
      </section>

      {/* Totals */}
      <h2 className="px-1 pt-1 text-base font-extrabold text-gray-900">Price Summary</h2>
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-transparent p-5">
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Subtotal</span>
          <span className="text-gray-800">${totals.subtotal.toFixed(2)}</span>
        </div>
        
        <div className="flex items-center justify-between gap-4 text-sm">
          {fulfillmentType === "pickup" ? (
            <span className="text-gray-500">Pickup fee</span>
          ) : (
            <button
              type="button"
              onClick={() => setFeeInfoType("delivery")}
              className="inline-flex items-center gap-1 text-gray-500 transition hover:text-gray-800"
              aria-label="Learn about the delivery fee"
            >
              Delivery Fee
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {hasFreeDelivery ? (
            <span className="flex items-center gap-2 font-medium text-gray-800">
              <span className="text-gray-400 line-through">
                ${totals.originalDeliveryFee.toFixed(2)}
              </span>
              <span>$0.00</span>
            </span>
          ) : (
            <span className="text-gray-800">
              ${totals.deliveryFee.toFixed(2)}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 text-sm">
          <button
            type="button"
            onClick={() => setFeeInfoType("service")}
            className="inline-flex items-center gap-1 text-gray-500 transition hover:text-gray-800"
            aria-label="Learn about the service fee"
          >
            Service Fee
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="text-gray-800">
            ${totals.serviceFee.toFixed(2)}
          </span>
        </div>
        
        <div className="flex items-center justify-between gap-4 text-sm">
          <button
            type="button"
            onClick={() => setFeeInfoType("tax")}
            className="inline-flex items-center gap-1 text-gray-500 transition hover:text-gray-800"
            aria-label="Learn how sales tax is calculated"
          >
            Estimated Tax
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="text-gray-800">
            {taxEstimateLoading
              ? "Calculating…"
              : taxEstimateError
                ? "Unavailable"
                : `$${totals.tax.toFixed(2)}`}
          </span>
        </div>
        
        <div className="flex justify-between border-t border-gray-200 pt-2 text-lg font-bold">
          <span className="text-gray-800">
            {fulfillmentType === "delivery"
              ? "Estimated total before tip"
              : "Estimated total"}
          </span>
          <span className="text-orange-600">
            ${estimatedTotalBeforeTip.toFixed(2)}
          </span>
        </div>
      </div>

      <AnimatePresence>
        {feeInfoType && (
          <FeeInfoSheet
            type={feeInfoType}
            estimatedTax={totals.tax}
            onClose={() => setFeeInfoType(null)}
          />
        )}
      </AnimatePresence>
      </section>
    </>
  );
}
