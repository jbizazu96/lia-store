"use client";

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {FileWarning} from "lucide-react";
import {CustomerAvatar, CustomerStatusBadge} from "@/components/admin/customers/CustomerParts";
import {CustomerOrdersCard} from "@/components/admin/customers/CustomerOrdersCard";
import {OrderZoneRequestCard} from "@/components/admin/customers/OrderZoneRequestCard";
import {ReasonDialog} from "@/components/admin/review/ReasonDialog";
import {AccountPage, type AccountPart} from "@/components/admin/review/AccountPage";
import {ActionButton, ContactFacts, Fact, reviewCardClass} from "@/components/admin/review/ReviewParts";
import {ZoneAssignmentCard} from "@/components/admin/review/ZoneAssignmentCard";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCustomerDetail} from "@/types/adminWorkspace";
import type {DeliveryZone} from "@/types/deliveryZone";
import {deletionStatus} from "@/utils/accountDeletions";
import {formatOrderDate, formatOrderDateOnly} from "@/utils/orderDisplay";

function MessagesCard({notifications}: {notifications: AdminCustomerDetail["notifications"]}) {
  return (
    <section aria-labelledby="messages-heading" className={reviewCardClass}>
      <h2 id="messages-heading" className="text-lg font-semibold text-slate-900">Latest messages</h2>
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

  const areaRequests = customer?.orderZoneRequests ?? [];
  const toAnswer = areaRequests.filter(({status}) => status === "pending_review").length;

  const partsOf = ({orders, zoneAssignment, notifications}: AdminCustomerDetail): AccountPart[] => {
    const requests: AccountPart[] = areaRequests.length === 0 ? [] : [{id: "requests", label: "Other areas", count: toAnswer, content: (
      <section aria-labelledby="requests-heading" className={reviewCardClass}>
        <h2 id="requests-heading" className="text-lg font-semibold text-slate-900">Wants to order from farther away</h2>
        <p className="mt-0.5 text-sm text-slate-600">They asked to order from a store outside their area.</p>
        <ul className="mt-5 divide-y divide-slate-100">
          {areaRequests.map((request) => <OrderZoneRequestCard key={request.id} request={request} zones={zones} writable={writable} onDecided={reload} />)}
        </ul>
      </section>
    )}];
    return [
      /* Whoever waits for an answer comes first. */
      ...(toAnswer > 0 ? requests : []),
      {id: "orders", label: "Orders", content: <CustomerOrdersCard orders={orders} linked={can("orders")} />},
      {id: "zones", label: "Delivery zones", content: (
        <ZoneAssignmentCard
          key={JSON.stringify(zoneAssignment)}
          accountType="customer"
          accountId={customerId}
          homeZoneId={zoneAssignment.homeZoneId}
          extraZoneIds={zoneAssignment.orderZoneIds}
          writable={writable}
          onSaved={reload}
        />
      )},
      ...(toAnswer > 0 ? [] : requests),
      {id: "messages", label: "Messages", content: <MessagesCard notifications={notifications} />},
    ];
  };

  return (
    <>
      <AccountPage
        one="customer"
        back={{href: `/customers${from ? `?status=${from}` : ""}`, label: "Customers"}}
        header={customer && {
          picture: <CustomerAvatar name={customer.profile.name} imageUrl={customer.profile.profileImageUrl} large />,
          name: customer.profile.name,
          pill: <CustomerStatusBadge status={customer.profile.accountStatus} />,
          line: customer.profile.createdAt && <span>Joined {formatOrderDateOnly(new Date(customer.profile.createdAt))}</span>,
        }}
        failed={failed}
        onRetry={() => void reload()}
        error={error}
        notice={customer?.deletionRequest && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <FileWarning aria-hidden="true" className="h-5 w-5 shrink-0 text-amber-700" />
            <p className="min-w-0 flex-1 basis-52"><span className="font-semibold">Asked to delete this account</span>{customer.deletionRequest.requestedAt && ` on ${formatOrderDateOnly(new Date(customer.deletionRequest.requestedAt))}`}. Status: {deletionStatus(customer.deletionRequest.status).label.toLowerCase()}.</p>
            {can("deletion_requests") && <Link href={`/requests/deletion/${customer.deletionRequest.id}`} className={`rounded font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-700 ${focusRing}`}>Open the request</Link>}
          </div>
        )}
        side={customer && (
          <>
            <h2 id="side-heading" className="text-lg font-semibold text-slate-900">{suspended ? "Suspended" : "About them"}</h2>
            {suspended && <p className="mt-2 break-words rounded-2xl bg-red-50 p-3 text-sm text-red-900"><span className="font-semibold">Why:</span> {customer.profile.suspensionReason || "No reason was saved."}</p>}
            <dl className="mt-4 space-y-4">
              <ContactFacts email={customer.profile.email} phone={customer.profile.phone} address={customer.address ?? ""} />
              <Fact label="Last order">{customer.orders[0]?.createdAt ? formatOrderDateOnly(new Date(customer.orders[0].createdAt)) : "No orders yet"}</Fact>
            </dl>
            {writable && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                {suspended
                  ? <ActionButton label="End suspension" tone="primary" busy={busy === "reinstate"} disabled={busy !== ""} onClick={() => void reinstate()} />
                  : <ActionButton label="Suspend customer" tone="danger" busy={false} disabled={busy !== ""} onClick={() => setSuspending(true)} />}
              </div>
            )}
          </>
        )}
        parts={customer ? partsOf(customer) : []}
      />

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
    </>
  );
}
