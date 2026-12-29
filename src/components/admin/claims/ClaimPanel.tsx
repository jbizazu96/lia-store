"use client";

import {useCallback} from "react";
import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {ClaimDecisionForm} from "@/components/admin/claims/ClaimDecisionForm";
import {ClaimPhoto} from "@/components/admin/claims/ClaimPhoto";
import {ClaimStatusBadge} from "@/components/admin/claims/ClaimStatusBadge";
import {MONEY_STATUS} from "@/components/admin/finance/MoneyParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminRefundClaimDetail} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminOrders";
import {moneyStatus} from "@/utils/moneyRecords";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";
import {claimNeedsPhoto, claimReasonLabel, REFUND_PARTS} from "@/utils/refundClaims";

const linkClass = "rounded font-medium text-orange-700 outline-none hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500";
const when = (value: string | null) => formatOrderDate(value ? new Date(value) : null);

function ClaimResult({claim}: {claim: AdminRefundClaimDetail}) {
  const {can} = useAdminAccess();
  const {refund, decision, order} = claim;
  const badge = refund && MONEY_STATUS[moneyStatus(refund.status, null, 0)];

  return (
    <section aria-label="Decision" className="space-y-4 border-t border-slate-100 p-4 sm:p-5">
      {refund && badge && (
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-base font-semibold text-slate-900">Refund of {formatCents(refund.amount, order.currency)}</h3>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.color}`}>{badge.label}</span>
          </div>
          {refund.completedAt && <p className="mt-1 text-sm text-slate-600">Sent {when(refund.completedAt)}</p>}
          {refund.lastError && <p className="mt-2 break-words text-sm font-medium text-red-700">{refund.lastError}</p>}
          {refund.status === "failed" && can("operations")
            ? <Link href="/admin/operations" className={`mt-2 inline-block text-sm ${linkClass}`}>Try again in System operations</Link>
            : can("finance") && <Link href="/admin/finance?view=refunds" className={`mt-2 inline-block text-sm ${linkClass}`}>See all refunds</Link>}
        </div>
      )}
      <div>
        <h3 className="text-sm font-semibold text-slate-900">Message to the customer</h3>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{decision.reason || "No message was sent."}</p>
        {decision.decidedAt && <p className="mt-1 text-xs text-slate-500">{claim.status === "approved" ? "Approved" : "Rejected"} {when(decision.decidedAt)}</p>}
      </div>
    </section>
  );
}

interface ClaimPanelProps {
  claimId: string;
  writable: boolean;
  backHref: string;
  onDecided: () => void;
}

export function ClaimPanel({claimId, writable, backHref, onDecided}: ClaimPanelProps) {
  const {can} = useAdminAccess();
  const {application: claim, failed, busy, error, reload, run} = useApplicationReview(useCallback(() => adminWorkspaceClientService.getRefundClaim(claimId), [claimId]));

  return (
    <article aria-label="Refund claim" className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
      <Link href={backHref} scroll={false} className={`m-4 mb-0 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 hover:text-orange-700 sm:mx-5 lg:hidden ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All claims
      </Link>
      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-b border-red-200 bg-red-50 p-4 sm:px-5">
          <p className="text-sm font-medium text-red-800">{claim ? "The newest details didn’t load." : "This claim didn’t load."}</p>
          <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-10 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 ${focusRing}`}>Try again</button>
        </div>
      )}
      {!claim ? !failed && (
        <div role="status" aria-label="Loading claim" className="animate-pulse space-y-4 p-5">
          <div className="h-6 w-1/2 rounded bg-slate-100" /><div className="h-24 rounded-xl bg-slate-100" /><div className="h-40 rounded-xl bg-slate-100" />
        </div>
      ) : (
        <>
          <header className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="text-lg font-semibold text-slate-900">{claimReasonLabel(claim.reason)}</h2>
              <ClaimStatusBadge status={claim.status} />
            </div>
            <p className="mt-1 break-words text-sm text-slate-500">
              {claim.customer.name}{claim.customer.email && <> · <a href={`mailto:${claim.customer.email}`} className={linkClass}>{claim.customer.email}</a></>}
            </p>
            <p className="mt-0.5 text-sm text-slate-500">
              {can("orders") ? <Link href={`/admin/orders/${claim.order.id}`} className={linkClass}>{displayOrderNumber(claim.order.orderNumber)}</Link> : displayOrderNumber(claim.order.orderNumber)} · {when(claim.createdAt)}
            </p>
          </header>
          <div className="space-y-5 px-4 pb-5 sm:px-5">
            <blockquote className="whitespace-pre-wrap break-words rounded-2xl rounded-tl-md bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-900">{claim.description || "The customer didn’t write anything."}</blockquote>
            {claim.evidence ? <ClaimPhoto url={claim.evidence.imageUrl} onReload={() => void reload()} /> : claimNeedsPhoto(claim.reason) && <p className="text-sm text-slate-500">No photo is available for this claim.</p>}
            <section aria-label="What the customer paid">
              <h3 className="text-sm font-semibold text-slate-900">What the customer paid</h3>
              <dl className="mt-1 divide-y divide-slate-100 text-sm">
                {REFUND_PARTS.filter(({key}) => claim.order.pricing[key] > 0).map(({key, label}) => (
                  <div key={key} className="flex justify-between gap-4 py-2"><dt className="text-slate-600">{label}</dt><dd className="tabular-nums text-slate-900">{formatCents(claim.order.pricing[key], claim.order.currency)}</dd></div>
                ))}
                <div className="flex justify-between gap-4 py-2 font-semibold text-slate-900"><dt>Total</dt><dd className="tabular-nums">{formatCents(claim.order.pricing.totalAmount, claim.order.currency)}</dd></div>
              </dl>
            </section>
          </div>
          {claim.status !== "pending_review" ? <ClaimResult claim={claim} /> : writable && (
            <ClaimDecisionForm
              claim={claim}
              busy={busy}
              error={error}
              onDecide={(decision) => void run(decision.decision, async () => {
                await adminWorkspaceClientService.decideRefundClaim(decision);
                onDecided();
              }, decision.decision === "approved" ? "Refund approved" : "Claim rejected")}
            />
          )}
        </>
      )}
    </article>
  );
}
