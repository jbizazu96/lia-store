"use client";

import {useCallback} from "react";
import Link from "next/link";
import {ClaimDecisionForm} from "@/components/admin/claims/ClaimDecisionForm";
import {ClaimPhoto} from "@/components/admin/claims/ClaimPhoto";
import {MONEY_STATUS} from "@/components/admin/finance/MoneyParts";
import {requestCardClass, RequestPage} from "@/components/admin/requests/RequestParts";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useAdminOverview} from "@/context/AdminOverviewContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminRefundClaimDetail} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminOrders";
import {moneyStatus} from "@/utils/moneyRecords";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";
import {claimNeedsPhoto, claimReasonLabel, REFUND_PARTS} from "@/utils/refundClaims";

const cardClass = `p-5 sm:p-6 ${requestCardClass}`;
const linkClass = "rounded font-medium text-orange-700 outline-none hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500";
const when = (value: string | null) => formatOrderDate(value ? new Date(value) : null);

/** What LIA answered, and where the money is. */
function ClaimResult({claim}: {claim: AdminRefundClaimDetail}) {
  const {can} = useAdminAccess();
  const {refund, decision, order} = claim;
  const badge = refund && MONEY_STATUS[moneyStatus(refund.status, null, 0)];

  return (
    <div className="mt-4 space-y-4">
      {refund && badge && (
        <div className="rounded-2xl bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <h3 className="font-semibold text-slate-900">Refund of {formatCents(refund.amount, order.currency)}</h3>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.color}`}>{badge.label}</span>
          </div>
          {refund.completedAt && <p className="mt-1 text-sm text-slate-600">Sent {when(refund.completedAt)}</p>}
          {refund.lastError && <p className="mt-2 break-words text-sm font-medium text-red-700">{refund.lastError}</p>}
          {refund.status === "failed" && can("operations")
            ? <Link href="/operations" className={`mt-2 inline-block text-sm ${linkClass}`}>Try again in System status</Link>
            : can("finance") && <Link href="/finance?view=refunds" className={`mt-2 inline-block text-sm ${linkClass}`}>See all refunds</Link>}
        </div>
      )}
      <div>
        <h3 className="text-sm font-semibold text-slate-900">Message to the customer</h3>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{decision.reason || "No message was sent."}</p>
        {decision.decidedAt && <p className="mt-1 text-xs text-slate-500">{claim.status === "approved" ? "Approved" : "Rejected"} {when(decision.decidedAt)}</p>}
      </div>
    </div>
  );
}

/** A customer who wants money back: what they wrote and paid, beside the answer. */
export function RefundRequestView({claimId}: {claimId: string}) {
  const {can, canWrite} = useAdminAccess();
  const {reload: reloadCounts} = useAdminOverview();
  const {application: claim, failed, busy, error, reload, run} = useApplicationReview(useCallback(() => adminWorkspaceClientService.getRefundClaim(claimId), [claimId]));
  const waiting = claim?.status === "pending_review";
  const order = claim && displayOrderNumber(claim.order.orderNumber);

  return (
    <RequestPage
      type="refund"
      id={claimId}
      request={claim && {
        name: claim.customer.name,
        line: <>
          <span>Wants money back for {can("orders") ? <Link href={`/orders/${claim.order.id}`} className={`break-all ${linkClass}`}>{order}</Link> : <span className="break-all">{order}</span>}</span>
          {claim.customer.email && <a href={`mailto:${claim.customer.email}`} className={`break-all ${linkClass}`}>{claim.customer.email}</a>}
        </>,
        status: claim.status,
        waiting,
        date: claim.createdAt,
      }}
      failed={failed}
      onRetry={() => void reload()}
      answerTitle={waiting ? "Your answer" : claim?.status === "approved" ? "LIA gave money back" : "LIA said no"}
      toAnswer={waiting && canWrite("refunds")}
      answer={claim && (!waiting ? <ClaimResult claim={claim} /> : canWrite("refunds") ? (
        <ClaimDecisionForm
          claim={claim}
          busy={busy}
          error={error}
          onDecide={(decision) => void run(decision.decision, () => adminWorkspaceClientService.decideRefundClaim(decision).finally(reloadCounts), decision.decision === "approved" ? "Refund approved" : "Claim rejected")}
        />
      ) : <p className="mt-2 text-sm text-slate-600">Nobody has answered yet.</p>)}
    >
      {claim && (
        <>
          <section aria-labelledby="wrote-heading" className={cardClass}>
            <h2 id="wrote-heading" className="text-lg font-semibold text-slate-900">{claimReasonLabel(claim.reason)}</h2>
            <blockquote className="mt-3 w-fit max-w-full whitespace-pre-wrap break-words rounded-3xl rounded-tl-lg bg-slate-100 px-4 py-3 text-[15px] leading-6 text-slate-900">{claim.description || "The customer didn’t write anything."}</blockquote>
            {claim.evidence
              ? <div className="mt-4"><ClaimPhoto url={claim.evidence.imageUrl} onReload={() => void reload()} /></div>
              : claimNeedsPhoto(claim.reason) && <p className="mt-3 text-sm text-slate-600">No photo is available for this claim.</p>}
          </section>
          <section aria-labelledby="paid-heading" className={cardClass}>
            <h2 id="paid-heading" className="text-lg font-semibold text-slate-900">What the customer paid</h2>
            <dl className="mt-2 divide-y divide-slate-100 text-sm">
              {REFUND_PARTS.filter(({key}) => claim.order.pricing[key] > 0).map(({key, label}) => (
                <div key={key} className="flex justify-between gap-4 py-2.5"><dt className="text-slate-600">{label}</dt><dd className="tabular-nums text-slate-900">{formatCents(claim.order.pricing[key], claim.order.currency)}</dd></div>
              ))}
              <div className="flex justify-between gap-4 pt-2.5 text-base font-semibold text-slate-900"><dt>Total</dt><dd className="tabular-nums">{formatCents(claim.order.pricing.totalAmount, claim.order.currency)}</dd></div>
            </dl>
          </section>
        </>
      )}
    </RequestPage>
  );
}
