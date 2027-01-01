import type {ReactNode} from "react";
import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {APPLICATION_STATUSES} from "@/config/applicationStatus";
import type {ApplicationReview} from "@/hooks/useApplicationReview";
import type {AdminApplicationStatus} from "@/types/adminWorkspace";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

interface Application {
  status: AdminApplicationStatus;
  submittedAt: string | null;
  applicationReview: Record<string, unknown>;
}

interface ReviewFrameProps<T extends Application> {
  review: ApplicationReview<T>;
  backHref: string;
  backLabel: string;
  title: (application: T) => string;
  /** Shown before the date the application was sent. */
  kind?: (application: T) => string;
  side: (application: T) => ReactNode;
  children: (application: T) => ReactNode;
}

/** The error sits at the top, but the button behind it may be far down the page. */
function bringIntoView(element: HTMLElement | null) {
  element?.scrollIntoView({block: "center"});
}

/** The header, messages and two-column layout around one store's or driver's application. */
export function ReviewFrame<T extends Application>({review, backHref, backLabel, title, kind, side, children}: ReviewFrameProps<T>) {
  const {application, failed, error, reload} = review;
  const status = APPLICATION_STATUSES.find(({value}) => value === application?.status);
  const rejection = application?.status === "rejected" && typeof application.applicationReview.reason === "string" ? application.applicationReview.reason : "";

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <Link href={backHref} className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> {backLabel}
      </Link>

      {application && (
        <header>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="min-w-0 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{title(application)}</h1>
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${status?.color ?? "bg-slate-100 text-slate-700"}`}>{status?.label ?? "Not sent yet"}</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">{[kind?.(application), application.submittedAt && `Applied ${formatOrderDateOnly(new Date(application.submittedAt))}`].filter(Boolean).join(" · ")}</p>
        </header>
      )}

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">{application ? "This page couldn’t refresh, so it may be out of date." : "This application didn’t load. Check your connection and try again."}</p>
          <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}
      {error && <p ref={bringIntoView} role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      {rejection && <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"><span className="font-semibold">Why it was rejected:</span> {rejection}</p>}

      {application ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="lg:sticky lg:top-20 lg:order-last">{side(application)}</div>
          <div className="min-w-0 space-y-5">{children(application)}</div>
        </div>
      ) : !failed && (
        <div role="status" aria-label="Loading application" className="animate-pulse space-y-5">
          <div className="h-9 w-72 max-w-full rounded-lg bg-slate-200/70" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]"><div className="h-96 rounded-2xl bg-slate-200/50" /><div className="h-72 rounded-2xl bg-slate-200/50" /></div>
        </div>
      )}
    </div>
  );
}
