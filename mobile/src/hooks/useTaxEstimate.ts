import {useEffect, useState} from "react";
import {estimateTax, type TaxRequest} from "@/services/checkout";

/* The server allows 30 estimates per 5 minutes, so wait for changes to stop. */
const PAUSE_MS = 600;

/* Tax in cents, undefined while loading, or null when it can't be estimated. */
export function useTaxEstimate(request: TaxRequest | null): number | null | undefined {
  const key = request ? JSON.stringify(request) : "";
  const [result, setResult] = useState<{key: string; cents: number | null}>();
  useEffect(() => {
    if (!key) return;
    let current = true;
    const timer = setTimeout(() => {
      estimateTax(JSON.parse(key) as TaxRequest).then(
        (cents) => { if (current) setResult({key, cents}); },
        (error) => {
          console.warn("Unable to estimate tax", error);
          if (current) setResult({key, cents: null});
        },
      );
    }, PAUSE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key]);
  return result?.key === key ? result.cents : undefined;
}
