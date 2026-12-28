import Link from "next/link";
import {AlertCircle, ArrowRight, CheckCircle2, Download} from "lucide-react";
import type {StoreWording} from "@/config/storeWording";
import type {StoreEarnings} from "@/services/store/storeWorkspaceClientService";
import {formatMoney} from "@/utils/formatMoney";
import {EarningsBreakdown} from "./EarningsBreakdown";
import {PayoutList} from "./PayoutList";

interface StoreEarningsViewProps {
  earnings: StoreEarnings;
  wording: StoreWording;
  onExport: () => void;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2";
const cardClass = "rounded-2xl border border-slate-200/80 bg-white";

function optionalMoney(value: number | null): string {
  return value === null ? "Not available" : formatMoney(value);
}

export function StoreEarningsView({earnings, wording, onExport}: StoreEarningsViewProps) {
  const {stripe} = earnings;
  const stripeReady = stripe.isReady && stripe.payoutsEnabled;
  const city = (earnings.timeZone.split("/").pop() ?? earnings.timeZone).replaceAll("_", " ");

  const stages = [
    {label: "Coming from LIA", note: "Completed orders being transferred", value: formatMoney(earnings.pendingBalance)},
    {label: "Processing in Stripe", note: "Received, not available yet", value: optionalMoney(earnings.stripePendingBalance)},
    {label: "Available in Stripe", note: "Ready to go to your bank", value: optionalMoney(earnings.availableBalance)},
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Earnings</h1>
          <p className="mt-1 text-sm text-slate-500">What you’ve made and where your money is · {city} time</p>
        </div>
        <button type="button" onClick={onExport} title="Download these totals as a CSV file" className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 ${focusRing}`}>
          <Download aria-hidden="true" className="h-4 w-4" /> Export
        </button>
      </header>

      {!stripeReady && (
        <section className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-start gap-3">
            <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h3 className="font-semibold text-amber-950">{stripe.requiresAction ? "Stripe needs more information" : "Finish setting up Stripe"}</h3>
              <p className="mt-0.5 text-sm text-amber-900">{stripe.requiresAction ? "Payouts can’t continue until you add it." : `Your ${wording.business} can’t receive payouts until this is done.`}</p>
            </div>
          </div>
          <Link href="/store/settings?section=payment" className={`inline-flex h-11 items-center justify-center rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`}>Open payment settings</Link>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-5 lg:gap-6">
        <section aria-label="Net earnings" className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-orange-600 to-orange-700 p-5 text-white sm:p-7 lg:col-span-3">
          <div>
            <h3 className="text-sm font-medium">Net earnings, all time</h3>
            <p className="mt-3 break-words text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{formatMoney(earnings.totalEarnings)}</p>
            <p className="mt-2 text-sm">After LIA commission and refunds</p>
          </div>
          <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-white/25 pt-5">
            {[{label: "This week", value: earnings.weeklyEarnings}, {label: "This month", value: earnings.monthlyEarnings}].map((period) => (
              <div key={period.label} className="min-w-0">
                <dt className="text-sm">{period.label}</dt>
                <dd className="mt-0.5 break-words text-xl font-semibold tabular-nums sm:text-2xl">{formatMoney(period.value)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${cardClass} flex flex-col p-5 sm:p-6 lg:col-span-2`}>
          <h3 className="text-base font-semibold text-slate-900">On the way to your bank</h3>
          <ol className="mt-5 flex-1">
            {stages.map((stage, index) => (
              <li key={stage.label} className="relative flex gap-3 pb-5 last:pb-0">
                {index < stages.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-3 top-7 w-px bg-slate-200" />}
                <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-50 text-xs font-bold text-orange-700">{index + 1}</span>
                <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{stage.label}</p>
                    <p className="text-xs text-slate-500">{stage.note}</p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{stage.value}</p>
                </div>
              </li>
            ))}
          </ol>
          {stripeReady && (
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm">
              <p className="flex items-center gap-1.5 text-slate-600"><CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0 text-green-600" /> Stripe is connected</p>
              <Link href="/store/settings?section=payment" className={`rounded font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>Manage</Link>
            </div>
          )}
        </section>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-5 lg:gap-6">
        <section className={`${cardClass} min-w-0 p-3 sm:p-4 lg:col-span-3`}>
          <div className="flex items-center justify-between px-3 pb-2 pt-2">
            <h3 className="text-base font-semibold text-slate-900">Recent payouts</h3>
            {earnings.payouts.length > 0 && (
              <Link href="/store/earnings/payouts" className={`inline-flex items-center gap-1 rounded text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>View all <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
            )}
          </div>
          <PayoutList payouts={earnings.payouts.slice(0, 10)} />
        </section>

        <div className="min-w-0 lg:col-span-2">
          <EarningsBreakdown totals={earnings} refunds={earnings.refundDeductions} net={earnings.totalEarnings} caption="All time. LIA pays the Stripe processing fees." wording={wording} />
        </div>
      </div>
    </div>
  );
}
