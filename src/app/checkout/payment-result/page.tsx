"use client";

import {Suspense, useEffect, useState, type ReactNode} from "react";
import Link from "next/link";
import {useRouter, useSearchParams} from "next/navigation";
import {AlertCircle, Check, Clock3} from "lucide-react";
import {mainButton, quietButton} from "@/components/customer/ui/Dialog";
import {
  BrandedLoader,
} from "@/components/ui/BrandedLoader";
import {
  useCheckoutPaymentStatus,
} from "@/hooks/useCheckoutPaymentStatus";
import {reportClientIssue} from "@/services/monitoring/clientErrorReporter";

const PAYMENT_CONFIRMATION_TIMEOUT_MS = 90_000;

function PaymentResultContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId")?.trim() ?? "";
  const checkoutSessionId = searchParams.get("checkoutSessionId")?.trim() ?? "";
  const [retrySignal, setRetrySignal] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const {
    loading,
    error,
    failureMessage,
    isConfirmed,
    hasPaymentFailed,
    isProcessing,
    isAwaitingPayment,
  } = useCheckoutPaymentStatus(checkoutSessionId || null, retrySignal);

  useEffect(() => {
    if (isConfirmed && orderId) {
      router.replace(`/orders/${encodeURIComponent(orderId)}`);
    }
  }, [isConfirmed, orderId, router]);

  useEffect(() => {
    if (!orderId || !checkoutSessionId || isConfirmed || hasPaymentFailed) {
      return;
    }

    const timer = window.setTimeout(() => {
      setTimedOut(true);
      reportClientIssue({
        area: "checkout.payment_confirmation_timeout",
        message: "Payment confirmation exceeded the customer wait limit",
        severity: "warning",
        metadata: {checkoutStatus: "pending_or_processing"},
      });
    }, PAYMENT_CONFIRMATION_TIMEOUT_MS);

    return () => window.clearTimeout(timer);
  }, [checkoutSessionId, hasPaymentFailed, isConfirmed, orderId, retrySignal]);

  const retryVerification = () => {
    setTimedOut(false);
    setRetrySignal((current) => current + 1);
  };

  const tryAgain = <Link href="/checkout" className={mainButton}>Back to checkout</Link>;

  if (!orderId || !checkoutSessionId) {
    return <Result kind="problem" title="We couldn&apos;t find this payment" message="Your cart is still here. Go back to checkout and try again.">{tryAgain}</Result>;
  }

  if (timedOut || error) {
    return (
      <Result kind="problem" title={error ? "We couldn’t check your payment" : "This is taking longer than usual"} message="Your payment may still go through, so please don’t pay again yet. Check again, or look at your orders.">
        <button type="button" onClick={retryVerification} className={mainButton}>Check again</button>
        <Link href="/orders" className={quietButton}>See your orders</Link>
        <Link href={`/help?from=payment&orderId=${encodeURIComponent(orderId)}`} className="flex h-12 items-center justify-center rounded-full text-[15px] font-semibold underline decoration-slate-300 underline-offset-4 outline-none hover:decoration-slate-900 focus-visible:ring-2 focus-visible:ring-orange-600">Contact LIA Support</Link>
      </Result>
    );
  }

  if (loading || isProcessing || isAwaitingPayment || isConfirmed) {
    return <Result kind="wait" title="Confirming your payment" message="Please keep this page open, and don’t pay again." />;
  }

  if (hasPaymentFailed) {
    return <Result kind="problem" title="Your payment didn’t go through" message={failureMessage || "Your payment was not completed."}>{tryAgain}</Result>;
  }

  return <Result kind="done" title="Payment received" message="LIA is finishing your order. This usually takes only a moment." />;
}

const ICONS = {
  wait: {Icon: Clock3, look: "bg-stone-100 text-slate-900"},
  problem: {Icon: AlertCircle, look: "bg-amber-50 text-amber-800"},
  done: {Icon: Check, look: "bg-emerald-50 text-emerald-700"},
};

/* The same look as the page of a placed order. */
function Result({kind, title, message, children}: {kind: keyof typeof ICONS; title: string; message: string; children?: ReactNode}) {
  const {Icon, look} = ICONS[kind];
  return (
    <main className="flex min-h-dvh items-center justify-center bg-white px-4 py-10 text-slate-900">
      <div className="w-full max-w-md text-center">
        <span className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${look}`}><Icon className="h-10 w-10" aria-hidden="true" /></span>
        <div role="status"><h1 className="mt-6 text-balance text-3xl font-bold tracking-tight">{title}</h1><p className="mt-3 text-pretty text-[15px] leading-6 text-slate-600">{message}</p></div>
        {children && <div className="mt-7 grid gap-3">{children}</div>}
      </div>
    </main>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={<BrandedLoader message="Checking payment" />}>
      <PaymentResultContent />
    </Suspense>
  );
}
