"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import Link from "next/link";
import {AlertTriangle, Bug, CheckCircle, ChevronRight, CircleDollarSign, Headphones, ListChecks, RefreshCw, RotateCcw, ShieldAlert, ShoppingCart, Store, Truck, type LucideIcon} from "lucide-react";
import {AppProblems} from "@/components/admin/operations/AppProblems";
import {FailedJobs} from "@/components/admin/operations/FailedJobs";
import {WorkspaceSearch} from "@/components/admin/operations/WorkspaceSearch";
import {focusRing} from "@/components/store/StoreFormFields";
import {withoutSitePrefix} from "@/config/sites";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminPermission} from "@/types/adminAccess";
import type {AdminOperationsOverview} from "@/types/adminWorkspace";
import {formatOrderDate} from "@/utils/orderDisplay";
import {groupAppProblems} from "@/utils/systemProblems";

/** The server sends at most this many app reports. */
const REPORT_LIMIT = 20;
const cardClass = "rounded-2xl border border-slate-200/80 bg-white";
const secondaryButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`;

type Tone = "good" | "warning" | "bad";
const TONES: Record<Tone, string> = {
  good: "bg-green-50 text-green-700",
  warning: "bg-amber-50 text-amber-700",
  bad: "bg-red-50 text-red-700",
};

const WAITING: Record<string, {label: string; icon: LucideIcon; permission: AdminPermission}> = {
  support: {label: "Support requests", icon: Headphones, permission: "support"},
  refund: {label: "Refund claims to review", icon: RotateCcw, permission: "refunds"},
  store: {label: "Store applications to review", icon: Store, permission: "stores"},
  driver: {label: "Driver applications to review", icon: Truck, permission: "drivers"},
};

function StatusTile({icon: Icon, label, value, note, tone}: {icon: LucideIcon; label: string; value: string; note: string; tone: Tone}) {
  return (
    <li className={`${cardClass} p-4 sm:p-5`}>
      <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${TONES[tone]}`}><Icon aria-hidden="true" className="h-5 w-5" /></span>
      <p className="mt-3 text-sm text-slate-500">{label}</p>
      <p className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </li>
  );
}

export function AdminOperationsView() {
  const {can, canWrite} = useAdminAccess();
  const [data, setData] = useState<AdminOperationsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (fresh = true) => {
    setLoading(true);
    try {
      setData(await (fresh ? adminWorkspaceClientService.getOperationsOverview.fresh() : adminWorkspaceClientService.getOperationsOverview()));
      setFailed(false);
    } catch (error) {
      console.error("Failed to load system operations:", error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setData(adminWorkspaceClientService.getOperationsOverview.last());
      void load(false);
    });
  }, [load]);

  const problems = useMemo(() => groupAppProblems(data?.errors ?? []), [data]);
  const controls = data?.controls;
  const checkoutPaused = Boolean(controls?.checkoutPaused || controls?.maintenanceMode);
  const paused = [
    controls?.maintenanceMode ? "Maintenance mode is on, so customers can’t check out." : controls?.checkoutPaused && "Checkout is paused, so customers can’t place orders.",
    controls?.transfersPaused && "Payouts to stores and drivers are paused.",
  ].filter(Boolean);
  /* Failed tasks have their own card on this page. */
  const waiting = data?.actionQueue.filter(({type}) => type !== "failed") ?? [];
  const canOpenControls = can("settings");

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">System operations</h1>
          <p className="mt-1 text-sm text-slate-500">What’s running, and what needs fixing</p>
        </div>
        <div className="flex gap-2">
          {canOpenControls && <Link href="/settings/operations" className={secondaryButton}><ShieldAlert aria-hidden="true" className="h-4 w-4" /> Emergency controls</Link>}
          <button data-admin-read-action type="button" disabled={loading} aria-label="Refresh" onClick={() => void load()} className={secondaryButton}>
            <RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">{data ? "This page couldn’t refresh, so it may be out of date." : "This page didn’t load. Check your connection and try again."}</p>
          <button data-admin-read-action type="button" disabled={loading} onClick={() => void load()} className={secondaryButton}>Try again</button>
        </div>
      )}

      {paused.length > 0 && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-red-700" />
          <p className="min-w-0 flex-1 basis-60 text-sm font-medium text-red-900">{paused.join(" ")}</p>
          {canOpenControls && <Link href="/settings/operations" className={secondaryButton}>Change this</Link>}
        </div>
      )}

      {data ? (
        <>
          <ul aria-label="System status" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatusTile icon={ShoppingCart} label="Checkout" value={checkoutPaused ? "Paused" : "Open"} note={checkoutPaused ? "Customers can’t order" : "Customers can order"} tone={checkoutPaused ? "bad" : "good"} />
            <StatusTile icon={CircleDollarSign} label="Payouts" value={data.controls.transfersPaused ? "Paused" : "Running"} note={data.health.lastReconciliationAt ? `Money checked ${formatOrderDate(new Date(data.health.lastReconciliationAt))}` : "Money not checked yet"} tone={data.controls.transfersPaused ? "bad" : "good"} />
            <StatusTile icon={ListChecks} label="Failed tasks" value={data.health.failedJobs === 0 ? "None" : String(data.health.failedJobs)} note={data.health.failedJobs === 0 ? "Everything finished" : "See what failed below"} tone={data.health.failedJobs === 0 ? "good" : "bad"} />
            <StatusTile icon={Bug} label="App problems" value={problems.length === 0 ? "None" : String(problems.length)} note={problems.length === 0 ? "In the last 30 days" : `From ${data.errors.length}${data.errors.length >= REPORT_LIMIT ? " or more" : ""} ${data.errors.length === 1 ? "report" : "reports"}`} tone={problems.length === 0 ? "good" : "warning"} />
          </ul>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-5">
              <FailedJobs jobs={data.failedJobs} writable={canWrite("operations")} onRetried={load} />
              <AppProblems problems={problems} />
            </div>
            <div className="min-w-0 space-y-5 max-lg:order-first">
              <WorkspaceSearch />
              <section aria-labelledby="waiting-heading" className={`${cardClass} p-4 sm:p-5`}>
                <h2 id="waiting-heading" className="text-base font-semibold text-slate-900">Waiting for you</h2>
                {waiting.length === 0 ? (
                  <p className="mt-3 flex items-center gap-2 text-sm font-medium text-green-700"><CheckCircle aria-hidden="true" className="h-5 w-5" /> You’re all caught up</p>
                ) : (
                  <ul className="-mx-2 mt-2">
                    {waiting.map((item) => {
                      const known = WAITING[item.type];
                      const Icon = known?.icon ?? ListChecks;
                      const row = (
                        <>
                          <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-500" />
                          <span className="min-w-0 flex-1 text-sm font-medium text-slate-800">{known?.label ?? item.label}</span>
                          <span className="rounded-full bg-orange-700 px-2.5 py-0.5 text-sm font-semibold tabular-nums text-white">{item.count}</span>
                        </>
                      );
                      return (
                        <li key={item.type}>
                          {!known || can(known.permission)
                            ? <Link href={withoutSitePrefix(item.href)} className={`flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-slate-50 ${focusRing}`}>{row}<ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300" /></Link>
                            : <div className="flex items-center gap-3 px-2 py-3">{row}</div>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </>
      ) : loading && (
        <div role="status" aria-label="Loading system operations" className="animate-pulse space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{Array.from({length: 4}, (_, index) => <div key={index} className={`${cardClass} h-36`} />)}</div>
          <div className={`${cardClass} h-64`} />
        </div>
      )}
    </div>
  );
}
