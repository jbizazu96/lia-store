import type {StoreWording} from "@/config/storeWording";
import type {Order} from "@/types/order";
import {formatMoney} from "@/utils/formatMoney";

interface PaymentSummaryProps {
  order: Order;
  wording: Pick<StoreWording, "business" | "Items" | "merchandise">;
}

function statusLabel(value: string | null | undefined): string {
  if (!value || value === "not_created") return "Not started";
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function Row({label, value, className = "text-slate-600"}: {label: string; value: string; className?: string}) {
  return (
    <div className={`flex items-baseline justify-between gap-4 text-sm ${className}`}>
      <dt>{label}</dt>
      <dd className="shrink-0 font-medium tabular-nums text-slate-900">{value}</dd>
    </div>
  );
}

/** What the business earns from an order. Shown to owners only. */
export function PaymentSummary({order, wording}: PaymentSummaryProps) {
  const financials = order.storeFinancials;
  const netEarning = financials?.netStoreEarning;
  const hasNetEarning = netEarning !== null && netEarning !== undefined;
  const commission = financials?.liaCommission;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <h3 className="text-base font-semibold text-slate-900">Your earnings</h3>
      <dl className="mt-4 space-y-2.5">
        <Row label={wording.Items} value={formatMoney(financials?.merchandiseSubtotal ?? order.pricing.subtotal)} />
        <Row label="Sales tax" value={formatMoney(financials?.salesTax ?? order.pricing.tax)} />
        <Row label={`Gross ${wording.business} amount`} value={formatMoney(financials?.grossStoreAmount ?? order.pricing.subtotal + order.pricing.tax)} className="border-t border-slate-100 pt-2.5 text-slate-700" />
        {commission !== null && commission !== undefined && <Row label="LIA commission" value={`−${formatMoney(commission)}`} />}
        {Boolean(financials?.storeRefundReversal) && <Row label="Refund adjustment" value={`−${formatMoney(financials?.storeRefundReversal ?? 0)}`} />}
        {Boolean(financials?.refundedMerchandise) && <Row label={`Refunded ${wording.merchandise}`} value={formatMoney(financials?.refundedMerchandise ?? 0)} />}
        {Boolean(financials?.refundedSalesTax) && <Row label="Refunded sales tax" value={formatMoney(financials?.refundedSalesTax ?? 0)} />}
      </dl>
      <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-orange-50 px-4 py-3">
        <p className="text-sm font-semibold text-orange-900">Net earning</p>
        <p className={hasNetEarning ? "text-xl font-bold tabular-nums text-orange-700" : "text-right text-sm font-medium text-orange-900"}>
          {hasNetEarning ? formatMoney(netEarning) : order.status === "cancelled" ? "Not available" : "Shown when completed"}
        </p>
      </div>
      <dl className="mt-4 space-y-2">
        <Row label="Settlement" value={statusLabel(financials?.settlementStatus)} />
        <Row label="Stripe transfer" value={statusLabel(financials?.transferStatus)} />
        {financials?.refundStatus && <Row label="Refund" value={statusLabel(financials.refundStatus)} />}
      </dl>
    </section>
  );
}
