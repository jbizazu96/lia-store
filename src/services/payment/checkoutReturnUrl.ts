/* Where Stripe sends the customer back after a payment that leaves the page, such as a bank's check. */
export function checkoutPaymentReturnUrl(
  orderId: string,
  checkoutSessionId: string,
): string {
  const resultUrl = new URL(
    "/checkout/payment-result",
    window.location.origin,
  );

  resultUrl.searchParams.set("orderId", orderId);
  resultUrl.searchParams.set("checkoutSessionId", checkoutSessionId);

  return resultUrl.toString();
}
