"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import Link from "next/link";
import {ArrowLeft, Lock} from "lucide-react";
import {SupportComposer} from "@/components/admin/support/SupportComposer";
import {SupportStatusBadge} from "@/components/admin/support/SupportStatusBadge";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {supportOwnerLabel} from "@/config/supportStatus";
import {accountSupportClientService, type AccountSupportMessage, type AccountSupportRequest} from "@/services/support/accountSupportClientService";
import {sentenceLabel} from "@/utils/adminOrders";
import {formatOrderDate} from "@/utils/orderDisplay";

export interface SupportAssignee {
  uid: string;
  name: string;
  email: string;
}

interface SupportConversationProps {
  requestId: string;
  /** What the list already knows, shown while the messages load. */
  listed: AccountSupportRequest | undefined;
  assignees: SupportAssignee[];
  writable: boolean;
  backHref: string;
  onChanged: (request: AccountSupportRequest) => void;
}

function Message({entry, ownerName}: {entry: AccountSupportMessage; ownerName: string}) {
  const isNote = entry.visibility === "internal";
  const fromLia = entry.senderType === "admin";
  const sender = entry.senderName || (fromLia ? "LIA Support" : ownerName);

  return (
    <li className={`max-w-[88%] ${isNote ? "mx-auto w-full" : fromLia ? "ml-auto" : "mr-auto"}`}>
      <p className={`flex items-center gap-1.5 text-xs text-slate-500 ${fromLia && !isNote ? "justify-end" : ""}`}>
        {isNote && <Lock aria-hidden="true" className="h-3 w-3" />}
        <span>{isNote ? `Private note by ${sender}` : sender} · {entry.createdAt ? formatOrderDate(new Date(entry.createdAt)) : "Just now"}</span>
      </p>
      <p className={`mt-1 whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
        isNote
          ? "border border-amber-200 bg-amber-50 text-amber-950"
          : fromLia
            ? "ml-auto w-fit rounded-tr-md bg-orange-100 text-slate-900"
            : "w-fit rounded-tl-md bg-slate-100 text-slate-900"
      }`}>{entry.message}</p>
    </li>
  );
}

export function SupportConversation({requestId, listed, assignees, writable, backHref, onChanged}: SupportConversationProps) {
  const [loaded, setLoaded] = useState<{request: AccountSupportRequest; messages: AccountSupportMessage[]} | null>(null);
  const [failed, setFailed] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState("");
  const messagesRef = useRef<HTMLDivElement>(null);
  const request = loaded?.request ?? listed;

  const load = useCallback(async () => {
    try {
      const result = await accountSupportClientService.getConversation(requestId);
      setLoaded(result);
      setFailed(false);
      onChanged(result.request);
    } catch (error) {
      console.error("Failed to load the support conversation:", error);
      setFailed(true);
    }
  }, [onChanged, requestId]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  /* Open at the newest message where the messages have their own scroll. */
  useEffect(() => {
    const box = messagesRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [loaded?.messages.length]);

  const assign = async (assigneeId: string) => {
    setAssigning(true);
    setAssignError("");
    try {
      await accountSupportClientService.assignAdmin(requestId, assigneeId);
      await load();
    } catch (error) {
      setAssignError(error instanceof Error ? error.message : "The request could not be assigned.");
    } finally {
      setAssigning(false);
    }
  };

  const assignedTo = request?.assignedTo;
  const options = assignedTo && !assignees.some(({uid}) => uid === assignedTo.uid) ? [assignedTo, ...assignees] : assignees;

  return (
    <article aria-label="Conversation" className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)]">
      <Link href={backHref} scroll={false} className={`inline-flex w-fit items-center gap-1.5 rounded-lg px-4 pt-4 text-sm font-semibold text-slate-600 hover:text-orange-700 sm:px-5 lg:hidden ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All requests
      </Link>

      {request && (
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 border-b border-slate-100 p-4 sm:p-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="break-words text-lg font-semibold text-slate-900">{request.ownerName}</h2>
              <SupportStatusBadge status={request.status} />
            </div>
            <p className="mt-1 break-words text-sm text-slate-500">
              {supportOwnerLabel(request.ownerType)} · {sentenceLabel(request.reason)}
              {request.ownerEmail && <> · <a href={`mailto:${request.ownerEmail}`} className="rounded font-medium text-orange-700 outline-none hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500">{request.ownerEmail}</a></>}
            </p>
          </div>
          {writable ? (
            <label className="w-full text-xs font-medium text-slate-500 sm:w-52">
              Handled by
              <select disabled={assigning} value={assignedTo?.uid ?? ""} onChange={(event) => void assign(event.target.value)} className={`${inputClass} mt-1`}>
                <option value="">Nobody yet</option>
                {options.map((option) => <option key={option.uid} value={option.uid}>{option.name || option.email}</option>)}
              </select>
            </label>
          ) : assignedTo && <p className="text-sm text-slate-500">Handled by <span className="font-medium text-slate-800">{assignedTo.name || assignedTo.email}</span></p>}
          {assignError && <p role="alert" className="w-full text-sm font-medium text-red-700">{assignError}</p>}
        </header>
      )}

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-b border-red-200 bg-red-50 p-4 sm:px-5">
          <p className="text-sm font-medium text-red-800">{loaded ? "The newest messages didn’t load." : "This conversation didn’t load."}</p>
          <button data-admin-read-action type="button" onClick={() => void load()} className={`h-10 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 ${focusRing}`}>Try again</button>
        </div>
      )}

      {loaded ? (
        <div ref={messagesRef} tabIndex={0} role="region" aria-label="Messages" className="min-h-40 overscroll-contain p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:p-5 lg:flex-1 lg:overflow-y-auto">
          <ol className="space-y-4">
            {loaded.messages.map((entry) => <Message key={entry.id} entry={entry} ownerName={loaded.request.ownerName} />)}
          </ol>
        </div>
      ) : !failed && (
        <div role="status" aria-label="Loading conversation" className="animate-pulse space-y-4 p-5">
          <div className="h-16 w-3/4 rounded-2xl bg-slate-100" />
          <div className="ml-auto h-16 w-2/3 rounded-2xl bg-slate-100" />
        </div>
      )}

      {loaded && writable && <SupportComposer request={loaded.request} onSaved={load} />}
    </article>
  );
}
