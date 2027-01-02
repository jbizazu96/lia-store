"use client";

import {useEffect, useRef, useState} from "react";
import {checkoutPaymentClientService, type EstimateCustomerTaxInput} from "@/services/payment/checkoutPaymentClientService";

/* The server allows a number of estimates in 5 minutes, so wait for changes to stop. */
const PAUSE_MS = 500;

/** The tax in cents, "loading", or null when it can't be estimated. Who orders doesn't change it. */
export function useCheckoutTaxEstimate(input: EstimateCustomerTaxInput | null): number | "loading" | null {
  const key = input ? JSON.stringify({...input, contactName: "", contactPhone: ""}) : "";
  const latest = useRef(input);
  const [result, setResult] = useState<{key: string; cents: number | null}>();

  useEffect(() => {
    latest.current = input;
  }, [input]);

  useEffect(() => {
    if (!key) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (!latest.current) return;
      checkoutPaymentClientService.estimateCheckoutTax(latest.current)
        .then(({taxAmount}) => {
          if (active) setResult({key, cents: taxAmount});
        })
        .catch((error) => {
          console.warn("Unable to estimate the tax:", error);
          if (active) setResult({key, cents: null});
        });
    }, PAUSE_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [key]);

  if (!key) return null;
  return result?.key === key ? result.cents : "loading";
}
