"use client";

/*
|--------------------------------------------------------------------------
| Order Actions
|--------------------------------------------------------------------------
|
| Displays only the fulfillment actions a store is authorized to perform.
|
| Store-controlled:   pending → accepted → preparing → ready_for_pickup
| Shipday-controlled: ready_for_pickup → out_for_delivery → completed
|
*/

import {useEffect, useState} from "react";
import Link from "next/link";
import {AlertCircle, CalendarClock, CheckCircle, Loader2, Truck, XCircle, type LucideIcon} from "lucide-react";
import {StoreDialog} from "@/components/store/StoreDialog";
import type {OrderScheduling, OrderStatus} from "@/types/order";

interface OrderActionsProps {
  status: OrderStatus;
  fulfillmentType: "delivery" | "pickup";
  business: string;
  customerPickupCode?: string | null;
  scheduling?: OrderScheduling;
  updating: boolean;
  onCompletePickup: (code: string) => Promise<void>;
  onStatusUpdate: (newStatus: OrderStatus, cancellationReason?: string) => Promise<void>;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2";
const primaryButton = `inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
const secondaryButton = `inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;

function StatusMessage({icon: Icon, tone, title, children}: {icon: LucideIcon; tone: string; title: string; children: string}) {
  return (
    <div className="flex items-start gap-3">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone}`}>
        <Icon aria-hidden="true" className="h-5 w-5" />
      </span>
      <div>
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <p className="mt-0.5 text-sm leading-6 text-slate-600">{children}</p>
      </div>
    </div>
  );
}

export function OrderActions({
  status,
  fulfillmentType,
  business,
  customerPickupCode,
  scheduling,
  updating,
  onCompletePickup,
  onStatusUpdate,
}: OrderActionsProps) {
  const [showCancellation, setShowCancellation] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");
  const [showScheduledInfo, setShowScheduledInfo] = useState(false);
  const [pickupCode, setPickupCode] = useState("");
  const [pickupError, setPickupError] = useState("");
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  const isPickup = fulfillmentType === "pickup";
  const preparationLeadMinutes = scheduling?.preparationLeadMinutes ?? 0;
  const preparationStart = scheduling?.timing === "scheduled" && scheduling.windowStart
    ? scheduling.windowStart.getTime() - preparationLeadMinutes * 60_000
    : null;
  const isEarly = preparationStart !== null && currentTime < preparationStart;
  const preparationStartLabel = preparationStart === null
    ? null
    : new Intl.DateTimeFormat("en-US", {
      timeZone: scheduling?.timezone || "America/Chicago",
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date(preparationStart));

  useEffect(() => {
    if (!isEarly) return;
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [isEarly]);

  const closeCancellation = () => {
    if (updating) return;
    setShowCancellation(false);
    setCancellationReason("");
  };

  const confirmCancellation = async () => {
    const reason = cancellationReason.trim();
    if (!reason) return;
    await onStatusUpdate("cancelled", reason);
    setShowCancellation(false);
    setCancellationReason("");
  };

  const completePickup = async () => {
    if (pickupCode.length !== 6 || updating) return;
    try {
      setPickupError("");
      await onCompletePickup(pickupCode);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      setPickupCode("");
      setPickupError(message.toLowerCase().includes("pickup code") ? message : "The pickup code could not be verified. Please try again.");
    }
  };

  const step = (title: string, description: string, label: string, busyLabel: string, onClick: () => void) => (
    <>
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
      <button type="button" onClick={onClick} disabled={updating} className={`mt-4 ${primaryButton}`}>
        {updating && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
        {updating ? busyLabel : label}
      </button>
    </>
  );

  const renderCurrentStep = () => {
    switch (status) {
      case "pending":
        return (
          <>
            {step("New order", "Check the items, then accept to let the customer know.", "Accept order", "Updating…", () => void onStatusUpdate("accepted"))}
            <button type="button" onClick={() => setShowCancellation(true)} disabled={updating} className={`mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-xl px-5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50 ${focusRing}`}>
              Cancel order
            </button>
          </>
        );
      case "accepted":
        return (
          <>
            {step(
              isEarly ? "Scheduled for later" : "Ready to prepare?",
              isEarly && preparationStartLabel ? `Preparation opens ${preparationStartLabel}.` : "Start when you begin putting this order together.",
              "Start preparing",
              "Updating…",
              () => (isEarly ? setShowScheduledInfo(true) : void onStatusUpdate("preparing")),
            )}
          </>
        );
      case "preparing":
        return isPickup
          ? step("Preparing the order", "Mark it ready when the customer can come and collect it.", "Ready for customer", "Updating…", () => void onStatusUpdate("ready_for_pickup"))
          : step("Preparing the order", "Mark it ready once it is packed. LIA will arrange a driver.", "Ready for driver", "Creating delivery…", () => void onStatusUpdate("ready_for_pickup"));
      case "ready_for_pickup":
        if (!isPickup) {
          return <StatusMessage icon={Truck} tone="bg-orange-50 text-orange-600" title="Waiting for a driver">LIA is assigning a driver. This page updates when the order is on its way.</StatusMessage>;
        }
        return (
          <form onSubmit={(event) => {
            event.preventDefault();
            void completePickup();
          }}>
            <h3 className="text-lg font-bold text-slate-900">Hand over the order</h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">Ask the customer for their six-digit pickup code before you hand it over.</p>
            {customerPickupCode && (
              <p className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-900">
                Customer’s code
                <span className="font-mono text-xl font-bold tracking-[0.2em]">{customerPickupCode}</span>
              </p>
            )}
            <label className="mt-4 block text-sm font-medium text-slate-700">
              Enter pickup code
              <input
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={pickupCode}
                onChange={(event) => {
                  setPickupError("");
                  setPickupCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                }}
                placeholder="000000"
                aria-invalid={Boolean(pickupError)}
                aria-describedby={pickupError ? "pickup-code-error" : undefined}
                className={`mt-1.5 h-14 w-full rounded-xl border bg-white text-center font-mono text-2xl font-bold tracking-[0.3em] outline-none transition focus:ring-2 ${
                  pickupError ? "border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-orange-500 focus:ring-orange-100"
                }`}
              />
            </label>
            {pickupError && (
              <p id="pickup-code-error" role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium text-red-700">
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> {pickupError}
              </p>
            )}
            <button type="submit" disabled={updating || pickupCode.length !== 6} className={`mt-3 ${primaryButton}`}>
              {updating ? "Checking…" : "Complete pickup"}
            </button>
          </form>
        );
      case "out_for_delivery":
        return <StatusMessage icon={Truck} tone="bg-orange-50 text-orange-600" title="On its way">The driver is delivering this order. It completes automatically.</StatusMessage>;
      case "completed":
        return <StatusMessage icon={CheckCircle} tone="bg-green-50 text-green-600" title="Order completed">{isPickup ? "The customer has collected this order." : "This order has been delivered."}</StatusMessage>;
      case "cancelled":
        return <StatusMessage icon={XCircle} tone="bg-red-50 text-red-600" title="Order cancelled">No further action is needed.</StatusMessage>;
      default:
        return null;
    }
  };

  const needsSupportToStop = ["accepted", "preparing", "ready_for_pickup", "out_for_delivery"].includes(status);

  return (
    <section aria-label="Order actions" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 print:hidden">
      {renderCurrentStep()}

      {needsSupportToStop && (
        <p className="mt-5 border-t border-slate-100 pt-4 text-sm leading-6 text-slate-600">
          Need to stop this order? The {business} can’t cancel or refund it after accepting.{" "}
          <Link href="/store/settings?section=support" className={`rounded font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>Contact LIA Support</Link>
        </p>
      )}

      {showScheduledInfo && (
        <StoreDialog
          title="This order is scheduled for later"
          icon={<CalendarClock aria-hidden="true" className="h-5 w-5" />}
          onClose={() => setShowScheduledInfo(false)}
          actions={<button type="button" onClick={() => setShowScheduledInfo(false)} className={primaryButton}>Got it</button>}
        >
          Start preparing at <strong className="font-semibold text-slate-900">{preparationStartLabel}</strong>. That gives the {business} {preparationLeadMinutes} minutes before the customer’s {fulfillmentType} window.
        </StoreDialog>
      )}

      {showCancellation && (
        <StoreDialog
          title="Cancel this order?"
          onClose={closeCancellation}
          actions={
            <>
              <button type="button" onClick={closeCancellation} disabled={updating} className={secondaryButton}>Keep order</button>
              <button
                type="button"
                onClick={() => void confirmCancellation()}
                disabled={updating || !cancellationReason.trim()}
                className={`inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
              >
                {updating ? "Cancelling…" : "Cancel order"}
              </button>
            </>
          }
        >
          <label className="block">
            Tell the customer why. The reason is saved with the order.
            <textarea
              value={cancellationReason}
              onChange={(event) => setCancellationReason(event.target.value)}
              placeholder="For example: An item is unavailable."
              rows={4}
              disabled={updating}
              className="mt-3 w-full resize-none rounded-xl border border-slate-200 p-3 text-base text-slate-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:opacity-60 sm:text-sm"
            />
          </label>
        </StoreDialog>
      )}
    </section>
  );
}
