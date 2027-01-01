"use client";

import {useEffect, useState, type ReactNode} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {ArrowLeft, ArrowRight, ChevronRight, Clock} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {REQUEST_TYPES} from "@/config/requestTypes";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminRequestListItem, AdminRequestType} from "@/types/adminWorkspace";
import {supportNumberText, supportOwnerLabel} from "@/config/supportStatus";
import {nextRequest, requestAddress, requestName, requestsAddress, requestStatus, requestsView, requestWish, type RequestsView} from "@/utils/adminRequests";
import {displayOrderNumber, formatOrderDateOnly} from "@/utils/orderDisplay";
import {isLate, timeSince} from "@/utils/waitingTime";

/* What the Requests page and each request's own page share. */

export const requestCardClass = "rounded-3xl border border-slate-200/80 bg-white";

/** The person's first letter. */
export function RequestFace({name}: {name: string}) {
  return <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-100 text-base font-bold uppercase text-orange-800">{name.trim().charAt(0) || "?"}</span>;
}

export function StatusPill({label, color}: {label: string; color: string}) {
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>{label}</span>;
}

/** How long someone has waited for LIA, in red once it is long; the date when they no longer wait. */
export function WaitingSince({date, waiting}: {date: string | null; waiting: boolean}) {
  const since = waiting ? timeSince(date) : null;
  if (!since) return date ? <span>{formatOrderDateOnly(new Date(date))}</span> : null;
  return (
    <span className={`inline-flex items-center gap-1 font-semibold ${isLate(date) ? "text-red-700" : "text-slate-700"}`}>
      <Clock aria-hidden="true" className="h-3.5 w-3.5" /> Waiting {since}
    </span>
  );
}

/** One request in the list: who asks, what they want and how long they have waited. */
export function RequestRow({request, view}: {request: AdminRequestListItem; view: RequestsView}) {
  const kind = REQUEST_TYPES.find(({type}) => type === request.type) ?? REQUEST_TYPES[0];
  const name = requestName(request);

  return (
    <Link href={requestAddress(request, view)} className="group flex items-start gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
      <RequestFace name={name} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="min-w-0 break-words font-semibold text-slate-900">{name}</span>
          {view.view === "answered" && <StatusPill {...requestStatus(request)} />}
        </span>
        <span className="mt-0.5 line-clamp-2 break-words text-sm text-slate-700">{requestWish(request)}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
          <WaitingSince date={request.date} waiting={view.view === "waiting"} />
          <span className="inline-flex items-center gap-1"><kind.icon aria-hidden="true" className="h-3.5 w-3.5" /> {kind.short} {supportNumberText(request.number)}</span>
          {request.type === "support" && <span>{supportOwnerLabel(request.ownerType)}</span>}
          {request.type === "refund" && <span className="break-all">{displayOrderNumber(request.orderNumber)}</span>}
          {request.handledBy && <span className="break-all">Handled by {request.handledBy}</span>}
        </span>
      </span>
      <ChevronRight aria-hidden="true" className="mt-3.5 h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </Link>
  );
}

/** Back to the list as it was, and on to whoever waits next. `status` looks again after an answer. */
export function RequestNav({type, id, status}: {type: AdminRequestType; id: string; status: string | undefined}) {
  const view = requestsView(useSearchParams());
  const [next, setNext] = useState<AdminRequestListItem | null>(null);

  useEffect(() => {
    let current = true;
    void adminWorkspaceClientService.getRequests()
      .then(({requests}) => { if (current) setNext(nextRequest(requests, {type, id})); })
      .catch((error) => console.error("Failed to find the next request:", error));
    return () => { current = false; };
  }, [id, status, type]);

  const linkClass = `inline-flex min-h-9 min-w-0 items-center gap-1.5 rounded-lg text-sm font-semibold transition-colors ${focusRing}`;
  return (
    <nav aria-label="Requests" className="flex items-center justify-between gap-4">
      <Link href={requestsAddress(view)} className={`shrink-0 text-slate-700 hover:text-orange-700 ${linkClass}`}><ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" /> Requests</Link>
      {next && (
        <Link href={requestAddress(next)} className={`text-orange-700 hover:text-orange-800 ${linkClass}`}>
          <span className="truncate"><span className="sr-only sm:not-sr-only">Next waiting: </span>{requestName(next)}</span> <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
        </Link>
      )}
    </nav>
  );
}

/** On phones the answer is further down. This floats over the page until someone gets there. */
export function JumpButton({to, label}: {to: string; label: string}) {
  const [far, setFar] = useState(false);
  useEffect(() => {
    const answer = document.getElementById(to);
    if (!answer) return;
    const observer = new IntersectionObserver(([entry]) => setFar(!entry.isIntersecting && entry.boundingClientRect.top > 0), {rootMargin: "0px 0px -96px"});
    observer.observe(answer);
    return () => observer.disconnect();
  }, [to]);

  if (!far) return null;
  return <a href={`#${to}`} className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-30 inline-flex h-12 -translate-x-1/2 items-center whitespace-nowrap rounded-full bg-orange-600/90 px-6 font-semibold text-white shadow-lg shadow-orange-950/20 backdrop-blur-md hover:bg-orange-700 lg:hidden ${focusRing}`}>{label}</a>;
}

interface RequestPageProps {
  type: AdminRequestType;
  id: string;
  /** Null while it loads. */
  request: {name: string; line: ReactNode; status: string; waiting: boolean; date: string | null} | null;
  failed: boolean;
  onRetry: () => void;
  /** The heading of the side card: "Your answer", or what was decided. */
  answerTitle: string;
  answer: ReactNode;
  /** True while there is something to decide. */
  toAnswer: boolean;
  children: ReactNode;
}

/** A request with a decision: what the person wrote beside "Your answer", which stays in view. */
export function RequestPage({type, id, request, failed, onRetry, answerTitle, answer, toAnswer, children}: RequestPageProps) {
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <RequestNav type={type} id={id} status={request?.status} />

      {request && (
        <header className="flex items-start gap-3 sm:gap-4">
          <RequestFace name={request.name} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="min-w-0 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{request.name}</h1>
              <StatusPill {...requestStatus({type, status: request.status})} />
            </div>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">{request.line}<WaitingSince date={request.date} waiting={request.waiting} /></p>
          </div>
        </header>
      )}

      {failed && <LoadFailed text={request ? "This page couldn’t refresh, so it may be out of date." : "This request didn’t load. Check your connection and try again."} onRetry={onRetry} />}

      {request ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="min-w-0 space-y-5">
            {children}
            {toAnswer && <JumpButton to="your-answer" label="Give your answer" />}
          </div>
          <section id="your-answer" aria-labelledby="answer-heading" className={`min-w-0 scroll-mt-20 p-5 sm:p-6 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6.5rem)] lg:overflow-y-auto ${requestCardClass}`}>
            <h2 id="answer-heading" className="text-lg font-semibold text-slate-900">{answerTitle}</h2>
            {answer}
          </section>
        </div>
      ) : !failed && (
        <div role="status" aria-label="Loading request" className="animate-pulse space-y-5 motion-reduce:animate-none">
          <div className="h-11 w-72 max-w-full rounded-xl bg-slate-200/70" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]"><div className="h-72 rounded-3xl bg-slate-200/50" /><div className="h-72 rounded-3xl bg-slate-200/50" /></div>
        </div>
      )}
    </div>
  );
}

export function LoadFailed({text, disabled = false, onRetry}: {text: string; disabled?: boolean; onRetry: () => void}) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-medium text-red-800">{text}</p>
      <button data-admin-read-action type="button" disabled={disabled} onClick={onRetry} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50 ${focusRing}`}>Try again</button>
    </div>
  );
}
