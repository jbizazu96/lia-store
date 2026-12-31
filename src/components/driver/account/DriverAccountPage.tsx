"use client";

import Link from "next/link";
import {ChevronLeft} from "lucide-react";
import type {ReactNode} from "react";
import {focusRing} from "@/components/store/StoreFormFields";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useDriverSummary} from "@/hooks/useDriverSummary";
import type {DriverWorkspaceSummary} from "@/types/driverWorkspace";

/** A small page under Account, with the way back on top. */
export function AccountPage({title, text, children}: {title: string; text?: string; children: ReactNode}) {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/settings" className={`-ml-2 inline-flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>
        <ChevronLeft aria-hidden="true" className="h-4 w-4" /> Account
      </Link>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
      {text && <p className="mt-2 text-slate-600">{text}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </div>
  );
}

export type DriverSummaryState = ReturnType<typeof useDriverSummary> & {summary: DriverWorkspaceSummary};

interface DriverSummaryContentProps {
  /** Forms wait for the newest data; other pages may start with an older copy. */
  form?: boolean;
  children: (state: DriverSummaryState) => ReactNode;
}

/** Loads the driver's account for a page, and says so when that fails. */
export function DriverSummaryContent({form = false, children}: DriverSummaryContentProps) {
  const state = useDriverSummary();
  const {summary, current, failed, load} = state;

  if (summary && (current || !form)) return children({...state, summary});
  if (!failed) return <PageContentSkeleton cards={0} rows={4} />;
  return (
    <section role="alert" className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center">
      <h2 className="text-lg font-semibold text-slate-900">We couldn’t load this page</h2>
      <p className="mt-1 text-sm text-slate-600">Check your internet and try again.</p>
      <button type="button" onClick={() => void load(true)} className={`mt-5 h-11 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-700 ${focusRing}`}>Try again</button>
    </section>
  );
}
