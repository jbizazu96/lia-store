import Link from "next/link";
import {ArrowRight, Check, ChevronRight, CircleAlert, Clock3, Wallet, type LucideIcon} from "lucide-react";
import {Road} from "@/components/auth/AuthPage";
import {focusRing} from "@/components/store/StoreFormFields";
import type {DriverPayment, DriverWorkspaceSummary} from "@/types/driverWorkspace";
import {driverTodos, type DriverTodo} from "@/utils/driverTodos";
import {formatMoney} from "@/utils/formatMoney";

const LATEST = 5;
const cardClass = "rounded-2xl border border-slate-200/80 bg-white";
const linkClass = `rounded-md text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`;

const TODO_LOOKS: Record<DriverTodo["kind"], {icon: LucideIcon; color: string}> = {
  fix: {icon: CircleAlert, color: "bg-red-50 text-red-700"},
  soon: {icon: Clock3, color: "bg-amber-50 text-amber-700"},
  wait: {icon: Clock3, color: "bg-slate-100 text-slate-600"},
};

const PAYMENT_STATUS: Record<DriverPayment["status"], {label: string; color: string}> = {
  paid: {label: "Sent", color: "bg-green-50 text-green-700"},
  pending: {label: "Not sent yet", color: "bg-amber-50 text-amber-800"},
  failed: {label: "Didn’t go through", color: "bg-red-50 text-red-700"},
};

function paymentDate(value: string | null): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-US", {weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}).format(new Date(value));
}

/* Wide screens: the road keeps to the right of the words. */
const WIDE_ROAD = "M-20 268 C 360 292 560 268 700 180 S 900 -10 1080 -20";

/** The orange top of Home: ready, or the first thing to fix. */
function Hero({firstName, fix, more}: {firstName: string; fix?: DriverTodo; more: number}) {
  return (
    <section className="relative -mx-4 -mt-4 overflow-hidden rounded-b-[2rem] bg-orange-700 px-5 pb-8 pt-[calc(2.5rem+env(safe-area-inset-top))] text-white sm:-mx-6 sm:-mt-6 sm:px-8 md:mx-0 md:mt-0 md:rounded-3xl md:py-9">
      {/* Phones and tablets: under the words, along the bottom. */}
      <svg viewBox="0 0 600 320" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full overflow-visible lg:hidden"><Road /></svg>
      <svg viewBox="0 0 1040 296" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"><Road path={WIDE_ROAD} /></svg>
      <div className={`relative flex flex-col items-start ${fix ? "min-h-52 md:min-h-56" : "min-h-44"}`}>
        <p className="font-medium text-orange-50">Hi {firstName}</p>
        <h1 className="mt-1 max-w-md text-balance text-3xl font-bold tracking-tight sm:text-4xl">{fix ? fix.title : "You’re ready to drive"}</h1>
        <p className="mt-2 max-w-sm text-orange-50">{fix ? fix.note : "New orders come to you in the Shipday app."}</p>
        {fix && (
          <Link href="/settings" className="mt-auto inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-orange-700 shadow-lg shadow-orange-950/20 outline-none transition-colors hover:bg-orange-50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-orange-700">
            {more > 0 ? `Fix it, and ${more} more` : "Fix it now"} <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        )}
      </div>
    </section>
  );
}

function Pay({totals}: Pick<DriverWorkspaceSummary, "totals">) {
  const rows = [["Today", totals.today], ["This month", totals.month], ["Not sent yet", totals.pending]] as const;
  return (
    <section aria-label="Your pay" className={`${cardClass} p-6`}>
      <h2 className="text-sm font-medium text-slate-600">Last 7 days</h2>
      <p className="mt-1 break-words text-4xl font-bold tracking-tight tabular-nums text-slate-900">{formatMoney(totals.week)}</p>
      <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
        {rows.map(([label, amount]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-semibold tabular-nums text-slate-900">{formatMoney(amount)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Todos({todos}: {todos: DriverTodo[]}) {
  if (todos.length === 0) {
    return (
      <section className={`${cardClass} flex items-center gap-3 p-5`}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700"><Check aria-hidden="true" className="h-5 w-5" /></span>
        <div>
          <h2 className="font-semibold text-slate-900">Nothing to do</h2>
          <p className="text-sm text-slate-600">Your documents and bank details are in order.</p>
        </div>
      </section>
    );
  }
  return (
    <section className={`${cardClass} p-3`}>
      <h2 className="px-3 pb-1 pt-2 font-semibold text-slate-900">Documents and bank</h2>
      <ul>
        {todos.map(({id, kind, title, note}) => {
          const {icon: Icon, color} = TODO_LOOKS[kind];
          return (
            <li key={id}>
              <Link href="/settings" className={`flex items-center gap-3 rounded-xl p-3 transition-colors hover:bg-slate-50 ${focusRing}`}>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${color}`}><Icon aria-hidden="true" className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900">{title}</span>
                  <span className="mt-0.5 block text-sm text-slate-600">{note}</span>
                </span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function LatestPay({payments, failed, onRetry}: {payments: DriverPayment[] | null; failed: boolean; onRetry: () => void}) {
  return (
    <section className={`${cardClass} p-3 sm:p-4`}>
      <div className="flex items-center justify-between gap-4 px-3 pb-1 pt-2">
        <h2 className="font-semibold text-slate-900">Latest deliveries</h2>
        {payments && payments.length > 0 && <Link href="/payments" className={linkClass}>See all</Link>}
      </div>
      {!payments ? (
        failed
          ? <p className="px-3 py-8 text-center text-sm text-slate-600">We couldn’t load them. <button type="button" onClick={onRetry} className={linkClass}>Try again</button></p>
          : <div aria-label="Loading" className="space-y-3 p-3">{[1, 2, 3].map((row) => <div key={row} className="h-12 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />)}</div>
      ) : payments.length === 0 ? (
        <div className="px-4 py-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Wallet aria-hidden="true" className="h-6 w-6" /></span>
          <p className="mt-3 font-semibold text-slate-900">No deliveries yet</p>
          <p className="mt-1 text-sm text-slate-600">What you earn from each delivery shows here.</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {payments.slice(0, LATEST).map((payment) => {
            const status = PAYMENT_STATUS[payment.status];
            return (
              <li key={payment.id} className="flex items-center gap-4 px-3 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-slate-900">{payment.orderNumber || "Delivery"}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{paymentDate(payment.paidAt ?? payment.createdAt)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row-reverse sm:items-center sm:gap-4">
                  <p className="font-bold tabular-nums text-slate-900 sm:w-20 sm:text-right">{formatMoney(payment.amount)}</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.color}`}>{status.label}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

interface DriverHomeViewProps {
  summary: DriverWorkspaceSummary;
  payments: DriverPayment[] | null;
  paymentsFailed: boolean;
  onRetry: () => void;
}

export function DriverHomeView({summary, payments, paymentsFailed, onRetry}: DriverHomeViewProps) {
  const todos = driverTodos(summary);
  const fixes = todos.filter((todo) => todo.kind === "fix");
  /* The first one is already in the orange card. */
  const others = fixes.length > 0 ? todos.slice(1) : todos;

  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <Hero firstName={summary.firstName} fix={fixes[0]} more={fixes.length - 1} />
      <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-3">
        <div className="space-y-4 md:space-y-6 lg:order-2">
          <Pay totals={summary.totals} />
          {(fixes.length === 0 || others.length > 0) && <Todos todos={others} />}
        </div>
        <div className="min-w-0 lg:col-span-2"><LatestPay payments={payments} failed={paymentsFailed} onRetry={onRetry} /></div>
      </div>
    </div>
  );
}
