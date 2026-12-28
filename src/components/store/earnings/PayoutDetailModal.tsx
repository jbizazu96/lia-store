"use client";

import Link from "next/link";
import {StoreDialog} from "@/components/store/StoreDialog";
import {useStoreWording} from "@/hooks/useStoreWording";
import type {StoreWorkspacePayout} from "@/services/store/storeWorkspaceClientService";
import {formatMoney} from "@/utils/formatMoney";
import {displayOrderNumber, formatOrderDate} from "@/utils/orderDisplay";
import {PayoutStatusBadge} from "./PayoutList";

interface PayoutDetailModalProps {
  payout: StoreWorkspacePayout;
  onClose: () => void;
}

const buttonClass = "inline-flex min-h-11 flex-1 items-center justify-center rounded-xl px-5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2";

function formatDate(value: string): string {
  const date = new Date(value);
  return !value || Number.isNaN(date.getTime()) ? "Not available" : formatOrderDate(date);
}

function Row({label, value, strong = false}: {label: string; value: string; strong?: boolean}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={strong ? "font-medium text-slate-900" : ""}>{label}</dt>
      <dd className={`min-w-0 break-all text-right tabular-nums text-slate-900 ${strong ? "font-semibold" : "font-medium"}`}>{value}</dd>
    </div>
  );
}

/*
 * Payout information is returned only by the authenticated store-workspace
 * callable. This component only presents that server-authorized response.
 */
export function PayoutDetailModal({payout, onClose}: PayoutDetailModalProps) {
  const wording = useStoreWording();

  return (
    <StoreDialog
      title="Payout details"
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={`${buttonClass} border border-slate-200 text-slate-700 hover:bg-slate-50`}>Close</button>
          {payout.orderId && <Link href={`/store/store-orders/${payout.orderId}`} className={`${buttonClass} bg-orange-600 text-white hover:bg-orange-700`}>View order</Link>}
        </>
      }
    >
      <div className="mt-2 flex items-center justify-between gap-4 rounded-xl bg-orange-50 p-4">
        <div>
          <p className="text-sm font-medium text-orange-900">Net earning</p>
          <p className="mt-0.5 text-3xl font-bold tracking-tight tabular-nums text-orange-700">{formatMoney(payout.netAmount)}</p>
        </div>
        <PayoutStatusBadge status={payout.status} />
      </div>

      <dl className="mt-5 space-y-2.5">
        <Row label={wording.merchandiseSubtotal} value={formatMoney(payout.merchandiseSubtotal)} />
        <Row label="Sales tax" value={formatMoney(payout.salesTax)} />
        <Row label="LIA commission" value={`−${formatMoney(payout.liaCommission)}`} />
        <div className="border-t border-slate-100 pt-2.5"><Row label="Stripe transfer" value={formatMoney(payout.originalTransferAmount)} strong /></div>
        {payout.refundedAmount > 0 && <Row label="Refund" value={`−${formatMoney(payout.refundedAmount)}`} />}
      </dl>

      <dl className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
        <Row label="Order" value={displayOrderNumber(payout.orderNumber)} />
        <Row label="Created" value={formatDate(payout.createdAt)} />
        {payout.status === "completed" && <Row label="Sent to Stripe" value={formatDate(payout.completedAt)} />}
        <Row label="Reference" value={payout.id} />
      </dl>

      <p className="mt-5 text-xs leading-5 text-slate-500">LIA pays the Stripe processing fees. Delivery fees, service fees and tips are never taken from the {wording.business}.</p>
    </StoreDialog>
  );
}
