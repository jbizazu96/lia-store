"use client";

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {ArrowLeft, FileWarning} from "lucide-react";
import {CustomerAvatar, CustomerStatusBadge} from "@/components/admin/customers/CustomerParts";
import {CustomerOrdersCard} from "@/components/admin/customers/CustomerOrdersCard";
import {OrderZoneRequestCard} from "@/components/admin/customers/OrderZoneRequestCard";
import {ReasonDialog} from "@/components/admin/review/ReasonDialog";
import {ActionButton, ContactFacts, reviewCardClass} from "@/components/admin/review/ReviewParts";
import {ZoneAssignmentCard} from "@/components/admin/review/ZoneAssignmentCard";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCustomerDetail} from "@/types/adminWorkspace";
import type {DeliveryZone} from "@/types/deliveryZone";
import {sentenceLabel} from "@/utils/adminOrders";
import {formatOrderDate, formatOrderDateOnly} from "@/utils/orderDisplay";

function MessagesCard({notifications}: {notifications: AdminCustomerDetail["notifications"]}) {
  return (
    <section aria-labelledby="messages-heading" className={reviewCardClass}>
      <h2 id="messages-heading" className="text-base font-semibold text-slate-900">Latest notifications</h2>
      <p className="mt-0.5 text-sm text-slate-500">What LIA sent them</p>
      {notifications.length === 0 ? <p className="mt-4 text-sm text-slate-500">Nothing yet.</p> : (
        <ul className="mt-2 divide-y divide-slate-100">
          {notifications.map((notification) => (
            <li key={notification.id} className="py-3.5">
              <p className="break-words text-sm font-medium text-slate-900">{notification.title}</p>
              {notification.body && <p className="mt-0.5 break-words text-sm text-slate-600">{notification.body}</p>}
              <p className="mt-1 text-xs text-slate-500">{[notification.createdAt && formatOrderDate(new Date(notification.createdAt)), notification.read ? "Read" : "Not read"].filter(Boolean).join(" · ")}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface AdminCustomerDetailViewProps {
  customerId: string;
  /** The list status to go back to. */
  from: "active" | "suspended" | null;
}

export function AdminCustomerDetailView({customerId, from}: AdminCustomerDetailViewProps) {
  const {can, canWrite} = useAdminAccess();
  const writable = canWrite("customers");
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const {application: customer, failed, busy, error, run, reload} = useApplicationReview(useCallback(() => adminWorkspaceClientService.getCustomer(customerId), [customerId]));
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [suspending, setSuspending] = useState(false);
  const hasOpenRequest = customer?.orderZoneRequests.some(({status}) => status === "pending_review") ?? false;

  /* Only needed to answer a request. */
  useEffect(() => {
    if (!hasOpenRequest) return;
    void adminWorkspaceClientService.getDeliveryZones()
      .then((result) => setZones(result.zones.filter((zone) => zone.isActive)))
      .catch((reason: unknown) => console.error("Failed to load delivery zones:", reason));
  }, [hasOpenRequest]);

  const reinstate = async () => {
    const agreed = await confirm({title: "End the suspension?", message: "They can use their account and order again. LIA tells them.", confirmLabel: "End suspension", cancelLabel: "Keep suspended"});
    if (agreed) await run("reinstate", () => adminWorkspaceClientService.setCustomerSuspension(customerId, false), "Suspension ended.");
  };

  const suspend = async (reason: string) => {
    await adminWorkspaceClientService.setCustomerSuspension(customerId, true, reason);
    setSuspending(false);
    showSuccess("Customer suspended.");
    await reload();
  };

  const suspended = customer?.profile.accountStatus === "suspended";

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <Link href={`/admin/customers${from ? `?status=${from}` : ""}`} className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All customers
      </Link>

      {customer && (
        <header className="flex items-center gap-4">
          <CustomerAvatar name={customer.profile.name} imageUrl={customer.profile.profileImageUrl} large />
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{customer.profile.name}</h1>
            {customer.profile.createdAt && <p className="mt-0.5 text-sm text-slate-500">Joined {formatOrderDateOnly(new Date(customer.profile.createdAt))}</p>}
          </div>
        </header>
      )}

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">{customer ? "This page couldn’t refresh, so it may be out of date." : "This customer didn’t load. Check your connection and try again."}</p>
          <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      {customer?.deletionRequest && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <FileWarning aria-hidden="true" className="h-5 w-5 shrink-0 text-amber-700" />
          <p className="min-w-0 flex-1 basis-52"><span className="font-semibold">Asked to delete this account</span>{customer.deletionRequest.requestedAt && ` on ${formatOrderDateOnly(new Date(customer.deletionRequest.requestedAt))}`}. Status: {sentenceLabel(customer.deletionRequest.status).toLowerCase()}.</p>
          {can("deletion_requests") && <Link href="/admin/deletion-requests" className={`rounded font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-700 ${focusRing}`}>Open deletion requests</Link>}
        </div>
      )}

      {customer ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-labelledby="account-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:sticky lg:top-8 lg:order-last">
            <div className="flex items-center justify-between gap-3">
              <h2 id="account-heading" className="text-base font-semibold text-slate-900">Account</h2>
              <CustomerStatusBadge status={customer.profile.accountStatus} />
            </div>
            {suspended && <p className="mt-3 break-words rounded-xl bg-red-50 p-3 text-sm text-red-900"><span className="font-semibold">Why:</span> {customer.profile.suspensionReason || "No reason was saved."}</p>}
            <dl className="mt-4 space-y-4"><ContactFacts email={customer.profile.email} phone={customer.profile.phone} address={customer.address ?? ""} /></dl>
            {writable && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                {suspended
                  ? <ActionButton label="End suspension" tone="primary" busy={busy === "reinstate"} disabled={busy !== ""} onClick={() => void reinstate()} />
                  : <ActionButton label="Suspend customer" tone="danger" busy={false} disabled={busy !== ""} onClick={() => setSuspending(true)} />}
              </div>
            )}
          </section>
          <div className="min-w-0 space-y-5">
            {customer.orderZoneRequests.length > 0 && (
              <section aria-labelledby="requests-heading" className={reviewCardClass}>
                <h2 id="requests-heading" className="text-base font-semibold text-slate-900">Requests to order from farther away</h2>
                <ul className="mt-4 divide-y divide-slate-100">
                  {customer.orderZoneRequests.map((request) => <OrderZoneRequestCard key={request.id} request={request} zones={zones} writable={writable} onDecided={reload} />)}
                </ul>
              </section>
            )}
            <CustomerOrdersCard orders={customer.orders} linked={can("orders")} />
            <ZoneAssignmentCard
              key={JSON.stringify(customer.zoneAssignment)}
              accountType="customer"
              accountId={customerId}
              homeZoneId={customer.zoneAssignment.homeZoneId}
              extraZoneIds={customer.zoneAssignment.orderZoneIds}
              writable={writable}
              onSaved={reload}
            />
            <MessagesCard notifications={customer.notifications} />
          </div>
        </div>
      ) : !failed && (
        <div role="status" aria-label="Loading customer" className="animate-pulse space-y-5">
          <div className="h-14 w-72 max-w-full rounded-xl bg-slate-200/70" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]"><div className="h-96 rounded-2xl bg-slate-200/50" /><div className="h-72 rounded-2xl bg-slate-200/50" /></div>
        </div>
      )}

      {suspending && (
        <ReasonDialog
          title="Suspend this customer?"
          description="They can’t use their account or place orders until you end the suspension. LIA sends them your reason."
          label="Reason"
          placeholder="Why is the account suspended?"
          confirmLabel="Suspend customer"
          onConfirm={suspend}
          onClose={() => setSuspending(false)}
        />
      )}
    </div>
  );
}
