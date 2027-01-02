"use client";

import {useEffect, useId, useMemo, useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {ArrowLeft, CreditCard, House, Store as StoreIcon} from "lucide-react";
import {CheckoutBox, linkButton, textField} from "@/components/checkout/CheckoutBox";
import type {PaymentState} from "@/components/checkout/CheckoutPaymentForm";
import {CheckoutSide, money, type CheckoutPrices} from "@/components/checkout/CheckoutSide";
import {ContactBox, contactProblem, type Contact} from "@/components/checkout/ContactBox";
import {OrderSuccess, type PlacedOrder} from "@/components/checkout/OrderSuccess";
import {OrderTime} from "@/components/checkout/OrderTime";
import {StripeCheckout} from "@/components/checkout/StripeCheckout";
import {TipChoice, type Tip} from "@/components/checkout/TipChoice";
import {FulfillmentSwitch} from "@/components/customer/cart/CartCard";
import {mainButton} from "@/components/customer/ui/Dialog";
import {StreetMap} from "@/components/customer/ui/StreetMap";
import {BrandedLoader} from "@/components/ui/BrandedLoader";
import {useCart} from "@/context/CartContext";
import {CustomerAddressProvider, useCustomerAddress} from "@/context/CustomerAddressContext";
import {useCheckout} from "@/hooks/useCheckout";
import {useCheckoutPaymentStatus} from "@/hooks/useCheckoutPaymentStatus";
import {useCheckoutPricing} from "@/hooks/useCheckoutPricing";
import {useCheckoutTaxEstimate} from "@/hooks/useCheckoutTaxEstimate";
import {useApplicableMarketplacePricing, useMarketplacePricingPolicy} from "@/hooks/useMarketplacePricingPolicy";
import {useOrderDeliveryPolicy} from "@/hooks/useOrderDeliveryPolicy";
import {usePrepareCheckoutPayment} from "@/hooks/usePrepareCheckoutPayment";
import {getEstimatedTime} from "@/services/delivery/distance";
import {checkoutPaymentReturnUrl} from "@/services/payment/checkoutReturnUrl";
import type {PrepareCustomerPaymentInput} from "@/services/payment/checkoutPaymentClientService";
import {isPickupLocationAllowed} from "@/services/pricing/pickupAvailability";
import {getOrderStatus} from "@/services/store/storeSchedule";
import {customerProfileClientService, type CustomerProfile} from "@/services/user/customerProfileClientService";
import type {CartItem} from "@/types/cart";
import type {CheckoutPaymentItemInput} from "@/types/checkoutPayment";
import type {ScheduledFulfillmentWindow} from "@/types/fulfillment";
import type {Store} from "@/types/store";
import {cityName} from "@/utils/cityName";
import {formatPhoneNumber} from "@/utils/phone";
import {fulfillmentSlots, isSchedulingEnabled, storeTimezone} from "../../../shared/delivery/fulfillmentSlots";
import {DEFAULT_TIP_CENTS, parseTip} from "../../../shared/utils/tip";

/* After this long, the page for slow payments takes over. */
const CONFIRMATION_MS = 45_000;

/* What the customer filled in. It stays when the address changes, which starts the page again. */
interface Draft {
  /* Null is what the account has. */
  contact: Contact | null;
  notes: {delivery: string; pickup: string};
  tip: Tip;
  time: ScheduledFulfillmentWindow | null;
}

/** One cart line as the server wants it. It looks up the prices itself. */
function asInput(item: CartItem): CheckoutPaymentItemInput {
  return {
    productId: item.id,
    quantity: item.quantity,
    size: item.size ?? null,
    ...(item.lineId && item.lineId !== item.id ? {lineId: item.lineId} : {}),
    ...(item.choices?.length ? {choices: item.choices.map(({groupId, choiceId}) => ({groupId, choiceId}))} : {}),
    ...(item.specialInstructions ? {specialInstructions: item.specialInstructions} : {}),
  };
}

const cents = (dollars: number) => Math.round(dollars * 100);

export default function CheckoutPage() {
  const router = useRouter();
  const {items, isLoading} = useCart();
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [draft, setDraft] = useState<Draft>({contact: null, notes: {delivery: "", pickup: ""}, tip: {choice: DEFAULT_TIP_CENTS, typed: ""}, time: null});
  const storeId = items[0]?.storeId ?? "";
  const {data, failed, retry} = useCheckout(storeId);
  const empty = !isLoading && !storeId && !placed;

  useEffect(() => {
    if (empty) router.replace("/home");
  }, [empty, router]);

  if (placed) return <OrderSuccess order={placed} />;
  if (failed || (data && !data.store)) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-white px-4 text-center text-slate-900">
        <h1 className="text-2xl font-bold tracking-tight">{failed ? "This didn't load" : "This store isn't available right now"}</h1>
        <p className="mt-2 text-slate-600">{failed ? "Check your internet, then try again. Your cart is safe." : "Your cart is safe. Try again later, or look at other stores."}</p>
        {failed ? <button type="button" onClick={retry} className={`${mainButton} mt-6`}>Try again</button> : <Link href="/home" className={`${mainButton} mt-6`}>See the stores</Link>}
      </main>
    );
  }
  if (!data?.store) return <BrandedLoader message="Preparing checkout" />;
  return (
    <CustomerAddressProvider>
      <Checkout store={data.store} profile={data.profile} draft={draft} onDraft={(changes) => setDraft((current) => ({...current, ...changes}))} onPlaced={setPlaced} />
    </CustomerAddressProvider>
  );
}

interface CheckoutProps {
  store: Store;
  profile: CustomerProfile;
  draft: Draft;
  onDraft: (changes: Partial<Draft>) => void;
  onPlaced: (order: PlacedOrder) => void;
}

function Checkout({store, profile, draft, onDraft, onPlaced}: CheckoutProps) {
  const router = useRouter();
  const formId = useId();
  const {items, totalPrice, fulfillmentType: way, setFulfillmentType, updateQuantity, clearCart} = useCart();
  const {address, ready: addressKnown, failed: addressFailed, change: changeAddress} = useCustomerAddress();
  const pickup = way === "pickup";
  const storeName = store.name.trim();

  /* Who, when and how much for the driver. */
  const contact = draft.contact ?? {name: profile.displayName, phone: formatPhoneNumber(profile.phone)};
  const missingContact = contactProblem(contact);
  const [editingContact, setEditingContact] = useState(Boolean(missingContact));
  const note = draft.notes[way];
  const [from] = useState(() => Date.now());
  const orderPolicy = useOrderDeliveryPolicy(store.id);
  const slots = useMemo(() => orderPolicy && isSchedulingEnabled(store, orderPolicy, way) ? fulfillmentSlots(store, orderPolicy, way, from) : [], [store, orderPolicy, way, from]);
  const {isOpen} = getOrderStatus(store);
  const time = draft.time && slots.some(({start}) => start === draft.time?.start) ? draft.time : null;
  const typedTip = draft.tip.choice === "other" ? parseTip(draft.tip.typed) : draft.tip.choice;
  const tipCents = pickup ? 0 : typedTip ?? 0;

  /* What LIA offers from this store to this address. */
  const applicable = useApplicableMarketplacePricing(store.id);
  const defaultPolicy = useMarketplacePricingPolicy();
  const {distanceMiles, isCalculatingDistance, distanceError, totals} = useCheckoutPricing({subtotal: totalPrice, tip: 0, store, address, fulfillmentType: way});
  const distanceKnown = Boolean(address) && !isCalculatingDistance && !distanceError && distanceMiles !== null;
  const pickupZone = applicable?.pickupDecision?.allowed === true;
  const pickupOffered = defaultPolicy?.pickupEnabled === true && (applicable?.storePickupEnabled ?? store.pickupEnabled === true);
  const pickupNearEnough = isPickupLocationAllowed(defaultPolicy, pickupZone, distanceKnown ? distanceMiles : null);
  const pickupKnown = defaultPolicy !== null && (pickupZone || distanceKnown || Boolean(address && distanceError));
  const mayPickUp = pickupOffered && (!pickupKnown || pickupNearEnough);
  const anyDistance = applicable?.decision?.zoneAccessType === "customer_order_zone";
  const mayDeliver = applicable?.decision?.allowed === true && (anyDistance || (distanceKnown && distanceMiles !== null && distanceMiles <= (applicable.policy?.maxRadiusMiles ?? 0)));
  const deliveryKnown = applicable !== null && Boolean(address) && (anyDistance || distanceKnown || Boolean(distanceError));
  const pickupOnly = deliveryKnown && !mayDeliver && pickupOffered && pickupNearEnough;

  useEffect(() => {
    if (!pickup && pickupOnly) setFulfillmentType("pickup");
    else if (pickup && pickupKnown && !mayPickUp) setFulfillmentType("delivery");
  }, [pickup, pickupOnly, pickupKnown, mayPickUp, setFulfillmentType]);

  /* What is sent to the server. A payment belongs to exactly this. */
  const input = useMemo<PrepareCustomerPaymentInput>(() => ({
    storeId: store.id,
    contactName: contact.name.trim(),
    contactPhone: contact.phone,
    items: items.map(asInput),
    fulfillmentType: way,
    fulfillmentTiming: time ? "scheduled" : "asap",
    ...(time ? {scheduledWindow: time} : {}),
    ...(!pickup && address ? {deliveryAddress: {street: address.street, city: address.city, state: address.state, zip: address.zip, latitude: address.latitude, longitude: address.longitude, formattedAddress: address.formattedAddress}} : {}),
    ...(note.trim() ? pickup ? {pickupInstructions: note.trim()} : {deliveryInstructions: note.trim()} : {}),
    tip: tipCents / 100,
  }), [store.id, contact.name, contact.phone, items, way, pickup, time, address, note, tipCents]);
  const key = JSON.stringify(input);

  const pricesKnown = defaultPolicy !== null && applicable !== null && (pickup ? pickupKnown : distanceKnown);
  const taxInput = useMemo(() => pricesKnown && items.length > 0 && !missingContact && (pickup || mayDeliver) ? {
    ...input,
    /* Neither changes the tax. */
    tip: 0,
    deliveryInstructions: undefined,
    pickupInstructions: undefined,
    fulfillmentTiming: "asap" as const,
    scheduledWindow: undefined,
    deliveryFee: totals.deliveryFee,
    serviceFee: totals.serviceFee,
  } : null, [pricesKnown, items.length, missingContact, pickup, mayDeliver, input, totals.deliveryFee, totals.serviceFee]);
  const tax = useCheckoutTaxEstimate(taxInput);

  /* The payment. It closes by itself when anything in the order changes. */
  const {loading: preparing, error: prepareError, preparedPayment, preparePayment, clearError} = usePrepareCheckoutPayment();
  const [paymentKey, setPaymentKey] = useState("");
  const [paymentState, setPaymentState] = useState<PaymentState>("loading");
  const [paid, setPaid] = useState(false);
  const payment = preparedPayment && (paid || paymentKey === key) ? preparedPayment : null;
  const changed = Boolean(preparedPayment) && !payment;
  const {isProcessing, isConfirmed} = useCheckoutPaymentStatus(payment?.checkoutSessionId ?? null);
  const finishing = paid || isProcessing || isConfirmed;
  const locked = preparing || finishing || (payment !== null && paymentState === "paying");

  useEffect(() => {
    if (!isConfirmed || !payment) return;
    onPlaced({id: payment.orderId, number: payment.orderNumber, total: payment.pricing.totalAmount, way, storeName});
    /* The server empties the saved cart too. */
    clearCart().catch((error) => console.error("The order is placed, but the cart could not be cleared:", error));
  }, [isConfirmed, payment, onPlaced, way, storeName, clearCart]);

  const opened = payment?.clientSecret ?? "";
  useEffect(() => {
    if (opened) document.getElementById("payment")?.scrollIntoView({behavior: "smooth", block: "start"});
  }, [opened]);

  const waitingFor = paid && payment ? checkoutPaymentReturnUrl(payment.orderId, payment.checkoutSessionId) : "";
  useEffect(() => {
    if (!waitingFor) return;
    const timer = window.setTimeout(() => {
      const {pathname, search} = new URL(waitingFor);
      router.replace(pathname + search);
    }, CONFIRMATION_MS);
    return () => window.clearTimeout(timer);
  }, [waitingFor, router]);

  /* Pickup needs it too, to know the store isn't too far. */
  const needsAddress = addressKnown && !address && !addressFailed && (!pickup || !pickupZone);

  /* Why the order can't be paid now. Empty when it can. */
  const minimumCents = (pickup ? defaultPolicy?.pickupMinimumOrderCents : applicable?.policy?.defaultMinimumOrderCents) ?? 0;
  const missingCents = minimumCents - cents(totalPrice);
  const problem = !pickup && addressFailed ? "Your address didn't load. Please reload this page."
    : !pickup && address && distanceError ? distanceError
      : !pickup && deliveryKnown && !mayDeliver ? "This store can't deliver to your address."
        : !isOpen && !time ? slots.length ? "This store is closed now. Choose a time for later." : "This store is closed now. You can order when it opens again."
          : missingCents > 0 ? `Add ${money(missingCents)} more to reach the minimum order.`
            : typedTip === null && !pickup ? "Check the driver tip." : "";

  const estimate: CheckoutPrices = {
    items: cents(totals.subtotal),
    delivery: pricesKnown ? cents(totals.deliveryFee) : null,
    usualDelivery: cents(totals.originalDeliveryFee),
    service: pricesKnown ? cents(totals.serviceFee) : null,
    tax,
    tip: tipCents,
    total: cents(totals.subtotal) + (pricesKnown ? cents(totals.deliveryFee) + cents(totals.serviceFee) : 0) + (typeof tax === "number" ? tax : 0) + tipCents,
  };
  /* Once the server has worked it out, show exactly what will be paid. */
  const prices: CheckoutPrices = payment ? {
    items: payment.pricing.subtotalAmount,
    delivery: payment.pricing.deliveryFeeAmount,
    usualDelivery: estimate.usualDelivery,
    service: payment.pricing.serviceFeeAmount,
    tax: payment.pricing.taxAmount,
    tip: payment.pricing.tipAmount,
    total: payment.pricing.totalAmount,
  } : estimate;

  const openPayment = async () => {
    clearError();
    setPaymentState("loading");
    const prepared = await preparePayment(input);
    if (!prepared) return;
    setPaymentKey(key);
    setEditingContact(false);
    if (!profile.phone) {
      customerProfileClientService.updateProfile({displayName: profile.displayName || contact.name.trim(), phone: contact.phone})
        .catch((error) => console.warn("Unable to keep the phone number:", error));
    }
  };

  /* One button for the whole page: it leads to what is missing, then to the payment, then pays. */
  const button = (className: string) => {
    const look = `${mainButton} w-full !px-5 disabled:!bg-stone-200 disabled:!text-slate-500 disabled:!opacity-100 ${className}`;
    const step = (words: string, onClick: () => void) => <button type="button" onClick={onClick} className={look}>{words}</button>;
    const amount = <span className="tabular-nums">{money(prices.total)}</span>;
    if (finishing) return <button type="button" disabled className={look}>Confirming your payment…</button>;
    if (payment) return <button type="submit" form={formId} disabled={paymentState !== "ready"} className={`${look} !justify-between`}><span>{paymentState === "paying" ? "Paying…" : "Place order"}</span>{amount}</button>;
    if (needsAddress) return step("Add your address", changeAddress);
    if (missingContact) return step(missingContact.replace(/\.$/, ""), () => {
      setEditingContact(true);
      document.getElementById("your-details")?.scrollIntoView({behavior: "smooth", block: "center"});
    });
    return <button type="button" onClick={() => void openPayment()} disabled={Boolean(problem) || preparing || !pricesKnown || tax === "loading"} className={`${look} !justify-between`}><span>{preparing ? "Opening the payment…" : "Continue to payment"}</span>{amount}</button>;
  };

  /* Why the button is off, right beside it. */
  const why = !payment && problem ? <p role="status" className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium leading-5 text-amber-900">{problem}</p> : null;

  const pins = useMemo(() => pickup
    ? store.latitude && store.longitude ? [{kind: "store" as const, latitude: store.latitude, longitude: store.longitude, label: storeName}] : []
    : address ? [{kind: "home" as const, latitude: address.latitude, longitude: address.longitude}] : [], [pickup, store.latitude, store.longitude, storeName, address]);
  const soon = !orderPolicy ? "" : pickup ? `about ${store.pickupPreparationMinutes ?? orderPolicy.defaultPreparationMinutes} min` : distanceKnown && distanceMiles !== null ? `about ${getEstimatedTime(distanceMiles, orderPolicy)}` : "";
  const WhereIcon = pickup ? StoreIcon : House;

  return (
    <div className="min-h-dvh bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="relative flex h-14 items-center px-4 md:h-[68px] md:px-6">
          <Link href={`/store/${store.id}`} className="flex h-11 items-center gap-2.5 rounded-full pr-3 text-[15px] font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-orange-600"><ArrowLeft className="h-5 w-5" aria-hidden="true" /><span>Back<span className="max-sm:sr-only"> to store</span></span></Link>
          <Link href="/home" aria-label="LIA, Home" className="absolute left-1/2 -translate-x-1/2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-orange-600"><Image src="/brand/lia-logo-transparent-256.png" alt="" width={56} height={56} className="h-12 w-12 object-contain md:h-14 md:w-14" priority /></Link>
        </div>
      </header>
      <h1 className="sr-only">Checkout</h1>

      {/* On a phone the order, its tip and the total come before the payment. */}
      <div className="flex flex-col gap-4 px-4 pb-32 pt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-0 lg:p-0">
        <main className="contents lg:mx-auto lg:block lg:w-full lg:max-w-[728px] lg:space-y-5 lg:px-6 lg:py-8">
          <div id="your-details" inert={locked} className="order-1 space-y-4 lg:space-y-5">
            <ContactBox contact={contact} email={profile.email} editing={editingContact} keepsPhone={!profile.phone} onChange={(next) => onDraft({contact: next})} onEditing={setEditingContact} />
            <CheckoutBox number={2} title={pickup ? "Pickup" : "Delivery"} action={<FulfillmentSwitch chosen={way} onChoose={(next) => { onDraft({time: null}); setFulfillmentType(next); }} mayDeliver={!pickupOnly} mayPickUp={mayPickUp} className="w-48 shrink-0 sm:w-56" />}>
              {pickupOnly && <p className="mt-3 text-sm leading-5 text-slate-600">This store can&apos;t deliver to your address. You can pick the order up.</p>}
              {pins.length > 0 && <StreetMap pins={pins} className="mt-4 h-40 rounded-xl sm:h-44" />}
              <div className="mt-4 flex items-start gap-3 text-[15px] leading-6">
                <WhereIcon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  {pickup ? <><p className="font-semibold">{storeName}</p><p className="text-slate-600">{store.address}, {cityName(store.city)}, {store.state} {store.zip}</p>{store.pickupInstructions && <p className="mt-1 text-sm leading-5 text-slate-600">{store.pickupInstructions}</p>}</>
                    : address ? <><p className="font-semibold">{address.street}</p><p className="text-slate-600">{address.city}, {address.state} {address.zip}</p></>
                      : <p className="text-slate-600">{addressKnown ? "Where should we bring it?" : "Loading your address…"}</p>}
                </div>
                {!pickup && addressKnown && <button type="button" onClick={changeAddress} aria-label={address ? "Change your address" : "Add your address"} className={linkButton}>{address ? "Change" : "Add"}</button>}
              </div>
              <label className="mt-4 block text-sm font-semibold">{pickup ? "Note for the store (optional)" : "Note for the driver (optional)"}
                <textarea rows={2} maxLength={500} value={note} onChange={(event) => onDraft({notes: {...draft.notes, [way]: event.target.value}})} placeholder={pickup ? undefined : "For example: ring the doorbell"} className={`${textField} mt-1.5 block resize-none py-2.5 font-normal`} />
              </label>
              <h3 className="mt-5 font-bold">{pickup ? "Pickup time" : "Delivery time"}</h3>
              <OrderTime way={way} timezone={storeTimezone(store)} from={from} slots={slots} chosen={time} isOpen={isOpen} soon={soon} onChoose={(next) => onDraft({time: next})} />
            </CheckoutBox>
          </div>

          <div id="payment" className="order-3 scroll-mt-20 lg:scroll-mt-24">
            <CheckoutBox number={3} title="Payment">
              {prepareError && !payment && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium leading-5 text-red-800">{prepareError}</p>}
              {payment ? (
                <div className="mt-4">
                  {finishing && <p role="status" className="rounded-xl bg-stone-50 px-4 py-3 text-[15px] leading-6">We are confirming your payment. Please keep this page open, and don&apos;t pay again.</p>}
                  <div className={finishing ? "hidden" : ""}><StripeCheckout key={payment.clientSecret} formId={formId} payment={payment} email={profile.email} phone={contact.phone} onState={setPaymentState} onPaid={() => setPaid(true)} /></div>
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-stone-100"><CreditCard className="h-6 w-6" aria-hidden="true" /></span>
                  <p className="text-[15px] leading-6 text-slate-600">{changed ? "Your order changed, so the payment closed. Open it again for the new total." : "Your saved cards and other ways to pay open here. You see the exact total before you pay."}</p>
                </div>
              )}
              <p className="mt-4 text-sm text-slate-600">Payments are handled by Stripe. LIA never sees your card number.</p>
            </CheckoutBox>
            <div className="mt-5 max-lg:hidden">{button("!h-14")}</div>
          </div>
        </main>
        <aside aria-label="Your order" className="order-2 rounded-2xl border border-slate-200 p-5 sm:p-6 lg:sticky lg:top-[69px] lg:h-[calc(100dvh-69px)] lg:overflow-y-auto lg:rounded-none lg:border-0 lg:border-l lg:px-7 lg:py-8">
          <CheckoutSide
            store={{id: store.id, name: storeName, logo: store.logoImageVariants?.medium || store.logoUrl}}
            items={items}
            way={way}
            prices={prices}
            locked={locked}
            button={<div className="space-y-3">{button("")}{why}</div>}
            tip={<TipChoice tip={draft.tip} cents={typedTip} onChange={(tip) => onDraft({tip})} />}
            onQuantity={updateQuantity}
          />
        </aside>
      </div>
      <div className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 lg:hidden">{why && <div className="mb-2.5 rounded-xl shadow-xl shadow-slate-900/15">{why}</div>}{button("!h-14 shadow-xl shadow-slate-900/25")}</div>
    </div>
  );
}
