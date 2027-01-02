"use client";

import {useState, type FormEvent} from "react";
import {PaymentElement, useElements, useStripe} from "@stripe/react-stripe-js";
import {checkoutPaymentReturnUrl} from "@/services/payment/checkoutReturnUrl";
import {reportClientIssue} from "@/services/monitoring/clientErrorReporter";

/* "loading" until Stripe's fields can be used, "paying" while it decides. */
export type PaymentState = "loading" | "ready" | "paying" | "failed";

const AREA = "checkout.stripe_confirmation";

interface CheckoutPaymentFormProps {
  /* The page's "Place order" buttons send this form. */
  formId: string;
  orderId: string;
  checkoutSessionId: string;
  email: string;
  phone: string;
  onState: (state: PaymentState) => void;
  /* Stripe took the payment. The order only counts once the server has confirmed it. */
  onPaid: () => void;
}

/** Shows Stripe's payment fields and confirms one prepared payment. Needs Stripe's Elements around it. */
export function CheckoutPaymentForm({formId, orderId, checkoutSessionId, email, phone, onState, onPaid}: CheckoutPaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [loaded, setLoaded] = useState(false);
  const [broken, setBroken] = useState(false);
  const [paying, setPaying] = useState(false);
  const [problem, setProblem] = useState("");

  /* True once Stripe has taken the payment. */
  const confirm = async (): Promise<boolean> => {
    if (!stripe || !elements) return false;
    const fields = await elements.submit();
    if (fields.error) {
      setProblem(fields.error.message?.trim() || "Please check your payment details.");
      return false;
    }
    /* Leaves the page only when a bank or wallet needs its own. */
    const {error, paymentIntent} = await stripe.confirmPayment({
      elements,
      confirmParams: {return_url: checkoutPaymentReturnUrl(orderId, checkoutSessionId)},
      redirect: "if_required",
    });
    if (error) {
      reportClientIssue({area: AREA, message: "Stripe rejected payment confirmation", error, metadata: {orderId}});
      setProblem(error.message?.trim() || "Your payment didn't go through. Please check your payment details and try again.");
      return false;
    }
    if (!paymentIntent) {
      reportClientIssue({area: AREA, message: "Stripe confirmation returned no PaymentIntent", metadata: {orderId}});
      setProblem("Stripe didn't tell us how the payment went. Please look at your orders before you try again.");
      return false;
    }
    if (paymentIntent.status === "succeeded" || paymentIntent.status === "processing") return true;
    setProblem(paymentIntent.status === "requires_payment_method"
      ? "Your payment wasn't accepted. Please choose another way to pay."
      : "Your payment isn't finished yet. Please check the details and try again.");
    return false;
  };

  const pay = async (event: FormEvent) => {
    event.preventDefault();
    if (!loaded || paying) return;
    if (!navigator.onLine) return setProblem("You are offline. Check your internet, then try again.");
    setPaying(true);
    onState("paying");
    setProblem("");
    let paid = false;
    try {
      paid = await confirm();
    } catch (error) {
      console.error("Stripe payment confirmation failed:", error);
      reportClientIssue({area: AREA, message: "Stripe payment confirmation failed", error, metadata: {orderId}});
      setProblem("Your payment didn't go through. Please try again.");
    }
    setPaying(false);
    if (paid) return onPaid();
    onState("ready");
  };

  return (
    <form id={formId} onSubmit={(event) => void pay(event)} noValidate>
      {!loaded && !broken && <div role="status" aria-label="Loading the ways to pay" className="h-48 animate-pulse rounded-2xl bg-stone-100" />}
      {!broken && (
        <div className={loaded ? "" : "h-0 overflow-hidden"}>
          <PaymentElement
            onReady={() => {
              setLoaded(true);
              onState("ready");
            }}
            onLoadError={({error}) => {
              setBroken(true);
              onState("failed");
              setProblem(error.message?.toLowerCase().includes("terminal state")
                ? "This payment is already being finished. Please wait, and don't pay again."
                : "The payment form didn't load. Please reload this page.");
            }}
            options={{
              defaultValues: {billingDetails: {...(email.trim() ? {email: email.trim()} : {}), ...(phone.trim() ? {phone: phone.trim()} : {})}},
              layout: {type: "accordion", defaultCollapsed: false, radios: "auto", spacedAccordionItems: false},
            }}
          />
        </div>
      )}
      {problem && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium leading-5 text-red-800">{problem}</p>}
    </form>
  );
}
