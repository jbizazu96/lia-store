"use client";

import {useMemo} from "react";
import {Elements} from "@stripe/react-stripe-js";
import {stripePromise} from "@/lib/stripe/stripeClient";
import type {PrepareCheckoutPaymentResult} from "@/types/checkoutPayment";
import {CheckoutPaymentForm, type PaymentState} from "./CheckoutPaymentForm";

interface StripeCheckoutProps {
  formId: string;
  payment: PrepareCheckoutPaymentResult;
  email: string;
  phone: string;
  onState: (state: PaymentState) => void;
  onPaid: () => void;
}

/** Stripe's own fields for one prepared payment. Card numbers never reach LIA. */
export function StripeCheckout({formId, payment, email, phone, onState, onPaid}: StripeCheckoutProps) {
  const {clientSecret, customerSessionClientSecret} = payment;
  const options = useMemo(() => ({
    clientSecret,
    /* Shows the cards this customer saved before. */
    customerSessionClientSecret,
    appearance: {
      theme: "stripe" as const,
      variables: {colorPrimary: "#ca3500", colorText: "#0f172b", colorDanger: "#c10007", borderRadius: "12px", fontFamily: "Inter, system-ui, sans-serif", fontSizeBase: "16px"},
    },
  }), [clientSecret, customerSessionClientSecret]);
  return (
    <Elements stripe={stripePromise} options={options}>
      <CheckoutPaymentForm formId={formId} orderId={payment.orderId} checkoutSessionId={payment.checkoutSessionId} email={email} phone={phone} onState={onState} onPaid={onPaid} />
    </Elements>
  );
}
