"use client";

import {useState} from "react";
import {ChevronLeft, ChevronRight, Wallet} from "lucide-react";
import {DeliveryPayRow} from "@/components/driver/DeliveryPayRow";
import {PagedList} from "@/components/store/PagedList";
import {focusRing} from "@/components/store/StoreFormFields";
import type {DriverEarnings} from "@/types/driverWorkspace";
import {dayName, paymentsByDay, weekRange, weekTotal} from "@/utils/driverEarningsWeek";
import {formatMoney} from "@/utils/formatMoney";
import {WeekChart} from "./WeekChart";

const DELIVERIES = 15;
/* The server goes back two years. */
const OLDEST_WEEK = 104;
const cardClass = "rounded-2xl border border-slate-200/80 bg-white";
const linkClass = `rounded-md text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`;
const arrowClass = `flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 text-slate-700 transition-colors enabled:hover:bg-slate-50 disabled:text-slate-300 ${focusRing}`;

interface DriverEarningsViewProps {
  earnings: DriverEarnings;
  /** The week that `earnings` is about. */
  weeksBack: number;
  /** Another week is on its way. */
  loading: boolean;
  failed: boolean;
  onWeek: (weeksBack: number) => void;
  onRetry: () => void;
}

/** The driver's pay, seven days at a time. Everything in the week card and the list is about the same days. */
export function DriverEarningsView({earnings, weeksBack, loading, failed, onWeek, onRetry}: DriverEarningsViewProps) {
  const {days, payments, waiting, totals, timeZone} = earnings;
  const [chosen, setChosen] = useState<string | null>(null);
  /* A day chosen in another week no longer counts. */
  const selected = days.some(({day}) => day === chosen) ? chosen : null;
  const listed = selected ? payments.filter(({day}) => day === selected) : payments;
  const today = weeksBack === 0 ? days[days.length - 1].day : null;
  const nameOf = (day: string) => day === today ? "Today" : dayName(day);
  const showWeek = (week: number) => {
    setChosen(null);
    onWeek(week);
  };

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Earnings</h1>
      <div className="mt-5 grid items-start gap-4 md:gap-6 lg:grid-cols-3">
        <section aria-label="Your pay by day" className={`${cardClass} min-w-0 p-5 sm:p-6 lg:col-span-2`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-medium text-slate-600">{weeksBack === 0 ? `Last 7 days, ${weekRange(days)}` : weekRange(days)}</h2>
            <div className="flex shrink-0 gap-2">
              <button type="button" aria-label="Earlier 7 days" disabled={weeksBack >= OLDEST_WEEK} onClick={() => showWeek(weeksBack + 1)} className={arrowClass}><ChevronLeft aria-hidden="true" className="h-5 w-5" /></button>
              <button type="button" aria-label="Later 7 days" disabled={weeksBack === 0} onClick={() => showWeek(weeksBack - 1)} className={arrowClass}><ChevronRight aria-hidden="true" className="h-5 w-5" /></button>
            </div>
          </div>
          <p className="break-words text-4xl font-bold tracking-tight text-slate-900">{formatMoney(weekTotal(earnings))}</p>
          <p className="mt-1 text-sm text-slate-600">{payments.length} {payments.length === 1 ? "delivery" : "deliveries"}</p>
          {failed && <p role="alert" className="mt-3 text-sm text-slate-600">We couldn’t load the newest numbers. <button type="button" onClick={onRetry} className={linkClass}>Try again</button></p>}
          {payments.length > 0 && <div className={`mt-4 transition-opacity ${loading ? "opacity-50" : ""}`}><WeekChart days={days} selected={selected} onSelect={setChosen} /></div>}
        </section>

        <div className="space-y-4 md:space-y-6 lg:row-span-2">
          <section aria-label="Totals" className={`${cardClass} p-5 sm:p-6`}>
            <dl className="space-y-3 text-sm">
              {([["This month", totals.month], ["All time", totals.lifetime], ["Not sent yet", totals.pending]] as const).map(([label, amount]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-slate-600">{label}</dt>
                  <dd className="font-semibold tabular-nums text-slate-900">{formatMoney(amount)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600">“Sent” means LIA sent it to your Stripe account. Your bank may need a few more days.</p>
          </section>
          {waiting.length > 0 && (
            <section className={`${cardClass} p-3`}>
              <h2 className="px-3 pb-1 pt-2 font-semibold text-slate-900">Waiting</h2>
              <PagedList label="Pages of waiting pay" items={waiting} pageSize={5} stacked>
                {(rows) => <ul className="divide-y divide-slate-100">{rows.map((payment) => <DeliveryPayRow key={payment.id} payment={payment} timeZone={timeZone} />)}</ul>}
              </PagedList>
            </section>
          )}
        </div>

        <section aria-label="Deliveries" className={`${cardClass} min-w-0 p-3 transition-opacity sm:p-4 lg:col-span-2 ${loading ? "opacity-50" : ""}`}>
          {payments.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Wallet aria-hidden="true" className="h-6 w-6" /></span>
              <h2 className="mt-3 font-semibold text-slate-900">No pay in these 7 days</h2>
              <p className="mt-1 text-sm text-slate-600">{totals.lifetime > 0 ? "Use the arrows to see other days." : "Each delivery you’re paid for shows here."}</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4 px-3 pb-1 pt-2">
                <h2 className="font-semibold text-slate-900">Deliveries</h2>
                {selected && <button type="button" onClick={() => setChosen(null)} className={linkClass}>Show all 7 days</button>}
              </div>
              {/* Another day or week starts at its first page. */}
              <PagedList key={`${weeksBack} ${selected}`} label="Pages of deliveries" items={listed} pageSize={DELIVERIES}>
                {(rows) => (
                  <div>
                    {paymentsByDay(rows).map(({day, payments: ofDay}) => (
                      <section key={day}>
                        <h3 className="flex justify-between gap-4 px-3 pb-1 pt-4 text-sm font-medium text-slate-600">
                          <span>{nameOf(day)}</span>
                          <span className="tabular-nums">{formatMoney(days.find((item) => item.day === day)?.amount ?? 0)}</span>
                        </h3>
                        <ul className="divide-y divide-slate-100">{ofDay.map((payment) => <DeliveryPayRow key={payment.id} payment={payment} timeOnly timeZone={timeZone} />)}</ul>
                      </section>
                    ))}
                  </div>
                )}
              </PagedList>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
