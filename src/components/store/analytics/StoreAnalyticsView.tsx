import {BarChart3, Clock, Package, Receipt, Star, Users, Wallet, type LucideIcon} from "lucide-react";
import {EarningsBreakdown} from "@/components/store/earnings/EarningsBreakdown";
import {GrowthComparison} from "@/components/store/GrowthBadge";
import type {StoreWording} from "@/config/storeWording";
import type {StoreAnalytics, StoreAnalyticsPeriod} from "@/services/store/storeWorkspaceClientService";
import {formatMoney} from "@/utils/formatMoney";
import {formatHour, hourColumns, orderColumns} from "@/utils/storeAnalyticsChart";
import {ColumnChart} from "./ColumnChart";

const cardClass = "min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6";
const count = new Intl.NumberFormat("en-US");

const PERIOD_WORDS: Record<StoreAnalyticsPeriod, {current: string; previous: string; unit: string}> = {
  week: {current: "this week", previous: "last week", unit: "day"},
  month: {current: "this month", previous: "last month", unit: "day"},
  year: {current: "this year", previous: "last year", unit: "month"},
};

function EmptyCard({icon: Icon, message}: {icon: LucideIcon; message: string}) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Icon aria-hidden="true" className="h-6 w-6" /></span>
      <p className="mt-3 text-sm text-slate-500">{message}</p>
    </div>
  );
}

export function StoreAnalyticsView({report, wording}: {report: StoreAnalytics; wording: StoreWording}) {
  const words = PERIOD_WORDS[report.period];
  const samePoint = report.growthBasis === "same_point";
  const hasOrders = report.totalOrders > 0;
  const salesLabel = wording.kind === "restaurant" ? "Food sales" : "Product sales";
  const busiest = Math.max(0, ...report.peakHours);
  const busiestHours = report.peakHours.flatMap((value, hour) => busiest > 0 && value === busiest ? [hour] : []);
  const topSales = report.topProducts[0]?.sales ?? 0;

  const metrics = [
    {label: "Average order", value: formatMoney(report.averageOrderValue), note: "Before tax, after refunds", icon: Receipt},
    {label: "Customers", value: count.format(report.totalCustomers), note: `Ordered ${words.current}`, icon: Users},
    {label: "Paid out", value: formatMoney(report.completedPayouts), note: `Sent to Stripe ${words.current}`, icon: Wallet},
    {label: "Rating", value: report.averageRating > 0 ? report.averageRating.toFixed(1) : "–", note: report.averageRating > 0 ? "Out of 5, all time" : "No ratings yet", icon: Star},
  ];
  const statuses = [
    {label: "Completed", value: report.completedOrders},
    {label: "Open", value: report.openOrders},
    {label: "Cancelled", value: report.cancelledOrders},
  ];
  const sales = [
    {label: salesLabel, sold: report.grossMerchandiseSales, refunded: report.refundedMerchandise, net: report.netMerchandiseSales},
    {label: "Sales tax", sold: report.salesTax, refunded: report.refundedSalesTax, net: report.netSalesTax},
  ];

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="grid gap-4 lg:grid-cols-5 lg:gap-6">
        <section aria-label="Net earnings" className="flex min-w-0 flex-col justify-between rounded-2xl bg-gradient-to-br from-orange-600 to-orange-700 p-5 text-white sm:p-7 lg:col-span-2">
          <div>
            <h3 className="text-sm font-medium">Net earnings {words.current}</h3>
            <p className="mt-3 break-words text-4xl font-bold tracking-tight sm:text-5xl lg:text-4xl xl:text-5xl">{formatMoney(report.netStoreEarnings)}</p>
            <div className="mt-3 text-xs"><GrowthComparison value={report.revenueGrowth} previous={words.previous} samePoint={samePoint} noun="earnings" onDark /></div>
          </div>
          <dl className="mt-8 border-t border-white/25 pt-5">
            <dt className="text-sm">{salesLabel}</dt>
            <dd className="mt-0.5 break-words text-xl font-semibold tabular-nums sm:text-2xl">{formatMoney(report.netMerchandiseSales)}</dd>
          </dl>
        </section>

        <section className={`${cardClass} lg:col-span-3`}>
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Paid orders</h3>
              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{count.format(report.totalOrders)}</p>
              <div className="mt-1 text-xs text-slate-500"><GrowthComparison value={report.orderGrowth} previous={words.previous} samePoint={samePoint} noun="orders" /></div>
            </div>
            <dl className="flex gap-5">
              {statuses.map((status) => (
                <div key={status.label}>
                  <dt className="text-xs text-slate-500">{status.label}</dt>
                  <dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{count.format(status.value)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-10">
            {hasOrders
              ? <ColumnChart title={`Paid orders per ${words.unit}, ${words.current}`} columns={orderColumns(report.orderSeries, report.period)} />
              : <EmptyCard icon={BarChart3} message={`No paid orders ${words.current} yet.`} />}
          </div>
        </section>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
            <dt className="flex items-center justify-between gap-2 text-sm font-medium text-slate-600">
              {metric.label}
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600"><metric.icon aria-hidden="true" className="h-[18px] w-[18px]" /></span>
            </dt>
            <dd className="mt-2">
              <span className="block break-words text-xl font-bold tracking-tight text-slate-900 sm:text-3xl">{metric.value}</span>
              <span className="mt-1.5 block text-xs text-slate-500">{metric.note}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <section className={cardClass}>
          <h3 className="text-base font-semibold text-slate-900">Top {wording.items}</h3>
          <p className="mt-1 text-sm text-slate-500">Units ordered, before any refunds</p>
          {report.topProducts.length === 0 ? <EmptyCard icon={Package} message={`No ${wording.items} sold ${words.current} yet.`} /> : (
            <ol className="mt-5 space-y-4">
              {report.topProducts.map((product, index) => (
                <li key={`${index}-${product.name}`}>
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="min-w-0 break-words font-medium text-slate-900">{product.name}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-slate-900">{count.format(product.sales)}</span>
                  </div>
                  <div aria-hidden="true" className="mt-1.5 h-2 rounded-r bg-orange-50">
                    <div className="h-full rounded-r bg-orange-600" style={{width: `${topSales > 0 ? (product.sales / topSales) * 100 : 0}%`}} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className={cardClass}>
          <h3 className="text-base font-semibold text-slate-900">Busiest times</h3>
          <p className="mt-1 text-sm text-slate-500">
            {busiestHours.length === 0 ? "When your customers order" : busiestHours.length <= 2 ? `Most orders come in around ${busiestHours.map(formatHour).join(" and ")}` : "No single hour stands out yet"}
          </p>
          <div className="mt-10">
            {busiest > 0
              ? <ColumnChart title={`Paid orders by hour of the day, ${words.current}`} columns={hourColumns(report.peakHours)} />
              : <EmptyCard icon={Clock} message={`No paid orders ${words.current} yet.`} />}
          </div>
        </section>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
        <EarningsBreakdown totals={report} refunds={report.storeRefundImpact} net={report.netStoreEarnings} caption={`From sales to earnings, ${words.current}.`} wording={wording} />

        <section className={cardClass}>
          <h3 className="text-base font-semibold text-slate-900">Sales and refunds</h3>
          <p className="mt-1 text-sm text-slate-500">All paid orders {words.current}, settled or not.</p>
          <table className="mt-4 w-full whitespace-nowrap text-right text-xs tabular-nums sm:text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <td />
                {["Sold", "Refunded", "Net"].map((heading) => <th key={heading} scope="col" className="py-2 pl-2 font-medium">{heading}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 border-t border-slate-100">
              {sales.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="whitespace-normal py-3 text-left font-normal text-slate-700">{row.label}</th>
                  <td className="py-3 pl-2 text-slate-900">{formatMoney(row.sold)}</td>
                  <td className="py-3 pl-2 text-slate-900">{row.refunded > 0 ? "−" : ""}{formatMoney(row.refunded)}</td>
                  <td className="py-3 pl-2 font-semibold text-slate-900">{formatMoney(row.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            {report.refundCount === 0
              ? `No refunds ${words.current}.`
              : <><span className="font-semibold text-slate-900">{formatMoney(report.customerRefundTotal)}</span> returned to customers in {count.format(report.refundCount)} {report.refundCount === 1 ? "refund" : "refunds"}, including fees and tips.</>}
          </p>
        </section>
      </div>
    </div>
  );
}
