"use client";

import {useCallback, type ReactNode} from "react";
import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {MoneyRow} from "@/components/admin/finance/MoneyParts";
import {LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminFinanceProblems} from "@/types/adminWorkspace";
import {moneyRecord, type MoneyRecord, type MoneyView} from "@/utils/moneyRecords";

/* The rest of a long list is one click away. */
const SHOWN = 3;

interface Problem {
  view: Exclude<MoneyView, "orders">;
  status: "failed" | "stuck";
  count: number;
  title: string;
  text: string;
  link?: {href: string; label: string};
}

interface RowTools {
  hrefFor: (view: MoneyView, status: string) => string;
  retryFor: (record: MoneyRecord) => ReactNode;
}

function ProblemCard({problem: {view, status, count, title, text, link}, hrefFor, retryFor}: RowTools & {problem: Problem}) {
  const linked = useAdminAccess().can("orders");
  const toRecords = useCallback(({records}: Awaited<ReturnType<typeof adminWorkspaceClientService.getMoneyRecords>>) => {
    const now = Date.now();
    return records.slice(0, SHOWN).map((item) => moneyRecord(view, item, now));
  }, [view]);
  const {application: records, failed, reload} = useApplicationReview(
    useCallback(async () => toRecords(await adminWorkspaceClientService.getMoneyRecords({view, status})), [status, toRecords, view]),
    useCallback(() => {
      const last = adminWorkspaceClientService.getMoneyRecords.last({view, status});
      return last && toRecords(last);
    }, [status, toRecords, view]),
  );
  const id = `${view}-${status}`;

  return (
    <section aria-labelledby={id} className={`overflow-hidden ${requestCardClass}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 pb-4 pt-5 sm:px-5">
        <div className="min-w-0 flex-1 basis-60">
          <h3 id={id} className="font-semibold text-slate-900">{title}</h3>
          <p className="mt-0.5 text-sm text-slate-600">{text} {link && <Link href={link.href} className={`rounded font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>{link.label}</Link>}</p>
        </div>
        {count > SHOWN && <Link href={hrefFor(view, status)} scroll={false} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>See all {count.toLocaleString("en-US")} <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>}
      </div>
      {failed && <div className="p-4 pt-0"><LoadFailed text="These payments didn’t load. Check your connection and try again." onRetry={() => void reload()} /></div>}
      {records ? (
        <ul className="divide-y divide-slate-100 border-t border-slate-100">{records.map((record) => <li key={record.id}><MoneyRow record={record} linked={linked} statusKnown action={retryFor(record)} /></li>)}</ul>
      ) : !failed && <div role="status" aria-label="Loading payments" className="mx-5 mb-5 h-16 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />}
    </section>
  );
}

/** The payments that failed or are stuck, customers' refunds first. */
export function FixFirst({problems, ...tools}: RowTools & {problems: AdminFinanceProblems}) {
  const {can, canWrite} = useAdminAccess();
  const failedText = canWrite("operations") ? "Read why, then try again." : "Ask an administrator who manages System status to try again.";
  const many = (count: number, one: string) => `${count.toLocaleString("en-US")} ${one}${count === 1 ? "" : "s"}`;
  const all: Problem[] = [
    {view: "refunds", status: "failed", count: problems.failedRefunds, title: `${many(problems.failedRefunds, "refund")} failed`, text: failedText},
    {view: "refunds", status: "stuck", count: problems.stuckRefunds, title: `${many(problems.stuckRefunds, "refund")} stuck`, text: "Customers may still be waiting for this money. LIA normally sends it within minutes."},
    {view: "payouts", status: "failed", count: problems.failedPayouts, title: `${many(problems.failedPayouts, "payout")} failed`, text: failedText},
    {view: "payouts", status: "stuck", count: problems.stuckPayouts, title: `${many(problems.stuckPayouts, "payout")} stuck`, text: "LIA normally sends them within minutes. Check that payouts aren’t paused.", link: can("settings") ? {href: "/settings", label: "Platform settings"} : undefined},
  ];

  return (
    <section aria-labelledby="fix-heading" className="space-y-3">
      <h2 id="fix-heading" className="text-lg font-semibold text-slate-900">Fix these first</h2>
      {all.filter(({count}) => count > 0).map((problem) => <ProblemCard key={`${problem.view}-${problem.status}`} problem={problem} {...tools} />)}
    </section>
  );
}
