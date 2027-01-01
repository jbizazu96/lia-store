import Link from "next/link";
import {ArrowRight, BarChart3, ChevronRight, ShoppingBag, Store, Truck, UsersRound, type LucideIcon} from "lucide-react";
import {Road} from "@/components/auth/AuthPage";
import {ColumnChart} from "@/components/store/analytics/ColumnChart";
import {focusRing} from "@/components/store/StoreFormFields";
import {HOME_DAYS, type useAdminHome} from "@/hooks/useAdminHome";
import type {AdminPermission} from "@/types/adminAccess";
import type {AdminHome, AdminPlatformReport, AdminWorkspaceOverview} from "@/types/adminWorkspace";
import {adminTodos, greeting, ORDER_STEPS, type AdminTodo} from "@/utils/adminHome";
import {formatCents} from "@/utils/adminOrders";
import {reportColumns} from "@/utils/platformReports";

type Can = (permission: AdminPermission) => boolean;

const number = new Intl.NumberFormat("en-US");
const cardClass = "min-w-0 rounded-3xl border border-slate-200/80 bg-white";
const linkClass = `rounded-md text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`;

/* Wide screens: the road keeps to the right of the words. */
const WIDE_ROAD = "M-20 268 C 360 292 560 268 700 180 S 900 -10 1080 -20";

/** The orange top: how much is waiting, and the first thing to do. */
function Hero({firstName, todos}: {firstName: string; todos: AdminTodo[]}) {
  const now = new Date();
  const waiting = todos.reduce((sum, {count}) => sum + count, 0);
  const [first] = todos;

  return (
    <section className="relative overflow-hidden rounded-3xl bg-orange-700 px-5 py-7 text-white sm:px-8 sm:py-9">
      {/* Phones and tablets: under the words, along the bottom. */}
      <svg viewBox="0 0 600 320" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full overflow-visible lg:hidden"><Road /></svg>
      <svg viewBox="0 0 1040 296" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"><Road path={WIDE_ROAD} /></svg>
      <div className={`relative flex flex-col items-start ${first ? "min-h-52 lg:min-h-44" : "min-h-36"}`}>
        <p className="text-sm font-medium text-orange-50">{new Intl.DateTimeFormat("en-US", {weekday: "long", month: "long", day: "numeric"}).format(now)}</p>
        <h1 className="mt-1 max-w-xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">{greeting(now.getHours())}{firstName && `, ${firstName}`}</h1>
        <p className="mt-2 max-w-sm text-orange-50">
          {waiting === 0 ? "You’re all caught up. Nothing is waiting for you." : `${number.format(waiting)} ${waiting === 1 ? "thing is" : "things are"} waiting for you.`}
        </p>
        {first && (
          <Link href={first.href} className="mt-auto inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 py-2.5 font-semibold text-orange-700 shadow-lg shadow-orange-950/20 outline-none transition-colors hover:bg-orange-50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-orange-700">
            {todos.length === 1 ? "Open" : "Start with"} {first.title.toLowerCase()} <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
          </Link>
        )}
      </div>
    </section>
  );
}

function Waiting({todos}: {todos: AdminTodo[]}) {
  return (
    <section aria-labelledby="waiting-heading" className={`${cardClass} p-3 sm:p-4`}>
      <h2 id="waiting-heading" className="px-3 pb-1 pt-2 text-lg font-semibold text-slate-900">Waiting for you</h2>
      <ul className="divide-y divide-slate-100">
        {todos.map(({id, title, note, count, href, icon: Icon, urgent}) => (
          <li key={id}>
            <Link href={href} className={`group flex items-center gap-3 rounded-2xl px-3 py-3.5 transition-colors hover:bg-slate-50 sm:gap-4 ${focusRing}`}>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${urgent ? "bg-red-50 text-red-700" : "bg-orange-50 text-orange-600"}`}><Icon aria-hidden="true" className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900">{title}</span>
                <span className="mt-0.5 block text-sm text-slate-600">{note}</span>
              </span>
              <span className={`flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-sm font-bold tabular-nums text-white ${urgent ? "bg-red-600" : "bg-orange-700"}`}>{number.format(count)}</span>
              <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Failed({what, onRetry}: {what: string; onRetry: () => void}) {
  return <p role="alert" className="py-8 text-center text-sm text-slate-600">{what} didn’t load. <button data-admin-read-action type="button" onClick={onRetry} className={linkClass}>Try again</button></p>;
}

const Loading = ({className}: {className: string}) => <div role="status" aria-label="Loading" className={`animate-pulse rounded-2xl bg-slate-100 motion-reduce:animate-none ${className}`} />;

/** Every order under way, as stops along the road from the store to the door. */
function OrdersNow({orders, failed, onRetry, linked}: {orders?: AdminHome["orders"]; failed: boolean; onRetry: () => void; linked: boolean}) {
  const total = orders ? ORDER_STEPS.reduce((sum, {status}) => sum + orders[status], 0) : 0;
  const last = ORDER_STEPS.length - 1;

  return (
    <section aria-labelledby="orders-heading" className={`${cardClass} p-5 sm:p-6`}>
      <h2 id="orders-heading" className="text-lg font-semibold text-slate-900">Orders right now</h2>
      {!orders ? failed ? <Failed what="The orders" onRetry={onRetry} /> : <Loading className="mt-4 h-72" /> : (
        <>
          <p className="mt-0.5 text-sm text-slate-600">{total === 0 ? "No order is under way" : `${number.format(total)} ${total === 1 ? "order is" : "orders are"} under way`}</p>
          <ol className="-mx-2 mt-3">
            {ORDER_STEPS.map(({status, label, note}, index) => {
              const count = orders[status];
              const content = (
                <>
                  {/* Each row draws its own piece of the road, so the stops always fit. */}
                  <span aria-hidden="true" className={`absolute left-[1.125rem] w-4 bg-orange-600 ${index === 0 ? "bottom-0 top-3 rounded-t-full" : index === last ? "bottom-3 top-0 rounded-b-full" : "inset-y-0"}`}><span className="absolute inset-y-0 left-[7px] border-l-2 border-dashed border-orange-200" /></span>
                  <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-4 text-sm font-bold tabular-nums ${count > 0 ? "border-orange-700 bg-white text-orange-700" : "border-white bg-slate-100 text-slate-500"}`}>{count > 99 ? "99+" : count}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-semibold ${count > 0 ? "text-slate-900" : "text-slate-600"}`}>{label}</span>
                    <span className="block text-sm text-slate-500">{note}</span>
                  </span>
                </>
              );
              const rowClass = "relative flex min-h-[3.75rem] items-center gap-3.5 rounded-xl px-2";
              return (
                <li key={status}>
                  {linked && count > 0
                    ? <Link href={`/orders?status=${status}`} className={`group transition-colors hover:bg-slate-50 ${rowClass} ${focusRing}`}>{content}<ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" /></Link>
                    : <div className={rowClass}>{content}</div>}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}

function LastDays({report, failed, onRetry}: {report: AdminPlatformReport | null; failed: boolean; onRetry: () => void}) {
  const facts = report && [
    {label: "Paid orders", value: number.format(report.metrics.confirmedOrders)},
    {label: "Customers paid", value: formatCents(report.metrics.grossSalesAmount)},
    {label: "New customers", value: number.format(report.metrics.newCustomers)},
  ];

  return (
    <section aria-labelledby="days-heading" className={`${cardClass} p-5 sm:p-6`}>
      <div className="flex items-center justify-between gap-4">
        <h2 id="days-heading" className="text-lg font-semibold text-slate-900">Last {HOME_DAYS} days</h2>
        <Link href={`/reports?days=${HOME_DAYS}`} className={linkClass}>Full report</Link>
      </div>
      {!report || !facts ? failed ? <Failed what="The last days" onRetry={onRetry} /> : <Loading className="mt-4 h-72" /> : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
            {facts.map(({label, value}) => (
              <div key={label} className="min-w-0">
                <dt className="text-sm text-slate-600">{label}</dt>
                <dd className="mt-0.5 break-words text-xl font-bold tracking-tight tabular-nums text-slate-900 sm:text-2xl">{value}</dd>
              </div>
            ))}
          </dl>
          {report.metrics.confirmedOrders > 0 ? (
            <div className="mt-10">
              <ColumnChart title={`Paid orders per day, last ${HOME_DAYS} days`} columns={reportColumns(report.daily)} className="h-44" />
              <p className="mt-3 text-xs text-slate-500">Paid orders per day</p>
            </div>
          ) : (
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600"><BarChart3 aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-400" /> Each day’s orders show here once customers order.</div>
          )}
        </>
      )}
    </section>
  );
}

function OnLia({totals, can}: {totals?: AdminHome["totals"]; can: Can}) {
  const tiles: Array<{label: string; value?: number; href: string; icon: LucideIcon; permission: AdminPermission}> = [
    {label: "Orders", value: totals?.orders, href: "/orders?status=all", icon: ShoppingBag, permission: "orders"},
    {label: "Customers", value: totals?.customers, href: "/customers", icon: UsersRound, permission: "customers"},
    {label: "Stores", value: totals?.stores, href: "/store-applications?status=approved", icon: Store, permission: "stores"},
    {label: "Drivers", value: totals?.drivers, href: "/driver-applications?status=approved", icon: Truck, permission: "drivers"},
  ];
  const tileClass = "block h-full rounded-2xl bg-slate-50 p-3.5 sm:p-4";

  return (
    <section aria-labelledby="totals-heading" className={`${cardClass} p-5 sm:p-6`}>
      <h2 id="totals-heading" className="text-lg font-semibold text-slate-900">On LIA so far</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {tiles.map(({label, value, href, icon: Icon, permission}) => {
          const content = (
            <>
              <span className="flex items-center gap-2 text-sm text-slate-600"><Icon aria-hidden="true" className="h-4 w-4 shrink-0" /> {label}</span>
              <span className="mt-1 block text-2xl font-bold tracking-tight tabular-nums text-slate-900">{value === undefined ? "–" : number.format(value)}</span>
            </>
          );
          return <li key={label}>{can(permission) ? <Link href={href} className={`${tileClass} transition-colors hover:bg-orange-50 ${focusRing}`}>{content}</Link> : <div className={tileClass}>{content}</div>}</li>;
        })}
      </ul>
    </section>
  );
}

interface AdminHomeViewProps extends ReturnType<typeof useAdminHome> {
  overview: AdminWorkspaceOverview;
  firstName: string;
  can: Can;
}

/** What waits for the administrator first, then the orders under way and how LIA is doing. */
export function AdminHomeView({overview, firstName, can, home, homeFailed, loadHome, report, reportFailed, loadReport}: AdminHomeViewProps) {
  const todos = adminTodos(overview.reviewQueue, can);

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
      <Hero firstName={firstName} todos={todos} />
      {/* Two columns on wide screens; the totals fill the side with room. Elsewhere one, where "order" puts the orders under way second. */}
      <div className="flex flex-col gap-4 sm:gap-5 xl:grid xl:grid-cols-3 xl:items-start">
        <div className="contents xl:col-span-2 xl:block xl:space-y-5">
          {todos.length > 0 && <div className="order-1"><Waiting todos={todos} /></div>}
          {can("reports") && <div className="order-3"><LastDays report={report} failed={reportFailed} onRetry={() => void loadReport()} /></div>}
          {todos.length === 0 && <div className="order-4"><OnLia totals={home?.totals} can={can} /></div>}
        </div>
        <div className="contents xl:block xl:space-y-5">
          <div className="order-2"><OrdersNow orders={home?.orders} failed={homeFailed} onRetry={() => void loadHome()} linked={can("orders")} /></div>
          {todos.length > 0 && <div className="order-4"><OnLia totals={home?.totals} can={can} /></div>}
        </div>
      </div>
    </div>
  );
}
