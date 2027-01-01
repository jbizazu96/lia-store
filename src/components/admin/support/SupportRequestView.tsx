"use client";

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {CheckCircle, History, LoaderCircle, Lock, RotateCcw} from "lucide-react";
import {LoadFailed, requestCardClass, RequestFace, RequestNav, StatusPill, WaitingSince} from "@/components/admin/requests/RequestParts";
import {Fact} from "@/components/admin/review/ReviewParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {ChatComposer} from "@/components/support/chat/ChatComposer";
import {ChatLoading, ChatMessages} from "@/components/support/chat/ChatMessages";
import {isWaitingSupport, supportNumberText, supportOwnerLabel, supportStatus, supportTopic} from "@/config/supportStatus";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useAdminOverview} from "@/context/AdminOverviewContext";
import {useSupportChat} from "@/hooks/useSupportChat";
import {adminWorkspaceClientService as workspace} from "@/services/admin/adminWorkspaceClientService";
import {accountSupportClientService as support, type AccountSupportRequest, type AdminConversation} from "@/services/support/accountSupportClientService";
import type {AdminRequestListItem} from "@/types/adminWorkspace";
import {requestAddress} from "@/utils/adminRequests";
import type {ChatLine, PendingLine} from "@/utils/chat";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const linkClass = "rounded break-all font-medium text-orange-700 outline-none hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500";

interface Assignee {uid: string; name: string; email: string}

/** Who of LIA looks after this conversation. */
function HandledBy({request, writable, onChanged}: {request: AccountSupportRequest; writable: boolean; onChanged: () => Promise<void>}) {
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const assigned = request.assignedTo;

  useEffect(() => {
    if (!writable) return;
    void support.getAssignees()
      .then((result) => setAssignees(result.assignees))
      .catch((problem) => console.error("Failed to load support administrators:", problem));
  }, [writable]);

  const assign = async (assigneeId: string) => {
    setBusy(true);
    setError("");
    try {
      await support.assignAdmin(request.id, assigneeId);
      await onChanged();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "This could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!writable) return <dl><Fact label="Handled by">{assigned ? assigned.name || assigned.email : "Nobody yet"}</Fact></dl>;
  const options = assigned && !assignees.some(({uid}) => uid === assigned.uid) ? [assigned, ...assignees] : assignees;
  return (
    <label className="block text-xs text-slate-500">
      Handled by
      <select disabled={busy} value={assigned?.uid ?? ""} onChange={(event) => void assign(event.target.value)} className={`${inputClass} mt-1`}>
        <option value="">Nobody yet</option>
        {options.map(({uid, name, email}) => <option key={uid} value={uid}>{name || email}</option>)}
      </select>
      {error && <span role="alert" className="mt-1 block text-sm font-medium text-red-700">{error}</span>}
    </label>
  );
}

/** What LIA finished for the same person before. */
function EarlierSupport({ownerId, without}: {ownerId: string; without: string}) {
  const [requests, setRequests] = useState<AdminRequestListItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const look = async () => {
    setBusy(true);
    setError("");
    try {
      setRequests((await workspace.getRequests({type: null, view: "history", ownerId})).requests.filter(({id}) => id !== without));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The history didn’t load. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-t border-slate-100 pt-4">
      {requests === null ? (
        <button data-admin-read-action type="button" disabled={busy} onClick={() => void look()} className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>
          {busy ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <History aria-hidden="true" className="h-4 w-4" />} Support history
        </button>
      ) : (
        <>
          <h2 className="font-semibold text-slate-900">Support history</h2>
          {requests.length === 0 ? <p className="mt-1 text-sm text-slate-600">Nothing else is done for them yet.</p> : (
            <ul className="mt-2 space-y-1">
              {requests.map((item) => (
                <li key={item.id}>
                  <Link href={requestAddress(item, {type: null, view: "history"})} className={`-mx-2 block rounded-xl px-2 py-2 transition-colors hover:bg-slate-50 ${focusRing}`}>
                    <span className="block text-sm font-semibold text-orange-700">{supportNumberText(item.number)} {supportTopic(item.reason)}</span>
                    <span className="block truncate text-sm text-slate-600">{item.date && formatOrderDateOnly(new Date(item.date))} · {item.message}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}

/** A conversation with a store, driver, customer or website visitor, as a chat. */
export function SupportRequestView({requestId}: {requestId: string}) {
  const {administrator, canWrite} = useAdminAccess();
  const {reload: reloadCounts} = useAdminOverview();
  const writable = canWrite("support");
  const [text, setText] = useState("");
  const [isNote, setIsNote] = useState(false);
  const [emailMissed, setEmailMissed] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState("");
  /* Followed only once we know that they have the chat. */
  const [live, setLive] = useState(false);
  const me = administrator.displayName || administrator.email;

  const linesOf = useCallback(({messages}: AdminConversation): ChatLine[] => messages.map(({id, visibility, senderType, senderName, message, createdAt}) => {
    const fromLia = senderType === "admin";
    /* A colleague's name, but not one's own. */
    return {id, side: visibility === "internal" ? "note" : fromLia ? "mine" : "theirs", sender: fromLia && senderName !== me ? senderName || "LIA Support" : "", text: message, at: createdAt};
  }), [me]);
  const fetchChat = useCallback(async (id: string) => {
    const result = await support.getConversation.fresh(id);
    setLive(result.request.channel === "chat");
    return result;
  }, []);
  const first = async () => {
    const result = await support.getConversation(requestId);
    setLive(result.request.channel === "chat");
    return result;
  };
  const {chat, lines, failed, load, write, retry, seenAt} = useSupportChat({requestId, live, fetchChat, linesOf, first});
  const request = chat?.request;

  const save = async ({side, text: message}: Pick<PendingLine, "side" | "text">) => {
    if (side === "note") return support.addInternalNote(requestId, message);
    const {emailed} = await support.answer(requestId, message);
    setEmailMissed(!emailed);
    reloadCounts();
  };
  const send = () => {
    const line = {side: isNote ? "note" as const : "mine" as const, text: text.trim()};
    setText("");
    setIsNote(false);
    void write(line.text, line.side, () => save(line));
  };

  const done = request?.status === "resolved";
  const setDone = async () => {
    setClosing(true);
    setCloseError("");
    try {
      await support.setDone(requestId, !done);
      await load();
      reloadCounts();
    } catch (problem) {
      setCloseError(problem instanceof Error ? problem.message : "This could not be saved. Please try again.");
    } finally {
      setClosing(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-3">
      <RequestNav type="support" id={requestId} status={request?.status} />
      {failed && <LoadFailed text={chat ? "The newest messages didn’t load." : "This conversation didn’t load. Check your connection and try again."} onRetry={() => void load()} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-label="Conversation" className={`flex h-[calc(100dvh-9rem)] min-h-[26rem] flex-col overflow-hidden sm:h-[calc(100dvh-10rem)] ${requestCardClass}`}>
          {request && (
            <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-slate-200/80 px-3 py-3 sm:px-5">
              <RequestFace name={request.ownerName} />
              <div className="min-w-0 flex-1">
                <h1 className="line-clamp-2 break-words text-lg font-bold tracking-tight text-slate-900">{request.ownerName}</h1>
                <p className="truncate text-sm text-slate-600">{[supportNumberText(request.number), supportOwnerLabel(request.ownerType), supportTopic(request.reason)].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden sm:block"><StatusPill {...supportStatus(request.status)} /></span>
                {writable && (
                  <button type="button" disabled={closing} onClick={() => void setDone()} className={`inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>
                    {closing ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : done ? <RotateCcw aria-hidden="true" className="h-4 w-4" /> : <CheckCircle aria-hidden="true" className="h-4 w-4 text-green-700" />} {done ? "Open again" : <span><span className="sr-only sm:not-sr-only">Mark as </span><span className="max-sm:capitalize">done</span></span>}
                  </button>
                )}
              </div>
              {closeError && <p role="alert" className="w-full text-sm font-medium text-red-700">{closeError}</p>}
            </header>
          )}
          {request ? <ChatMessages lines={lines} face={{name: request.ownerName}} seenAt={live ? seenAt : undefined} onRetry={(id) => retry(id, save)} /> : failed ? <div className="flex-1 bg-slate-50" /> : <ChatLoading />}
          {request && emailMissed && (
            <p role="alert" className="shrink-0 border-t border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-950">
              Your answer is saved, but the email couldn’t be sent.<> Write to <a href={`mailto:${request.ownerEmail}`} className="break-all rounded font-semibold underline outline-none focus-visible:ring-2 focus-visible:ring-orange-500">{request.ownerEmail}</a> yourself.</>
            </p>
          )}
          {request && done && <p role="status" className="shrink-0 border-t border-slate-200/80 p-4 text-sm text-slate-700">This is done and in the support history. {writable && "Open it again to write something."}</p>}
          {request && writable && !done && (
            <ChatComposer label={isNote ? "Private note" : `Message to ${request.ownerName}`} placeholder={isNote ? "Only LIA administrators see this" : "Write a message"} value={text} onChange={setText} onSend={send} note={isNote}>
              <button type="button" aria-pressed={isNote} onClick={() => setIsNote((current) => !current)} className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 font-semibold transition-colors ${focusRing} ${isNote ? "border-amber-400 bg-amber-100 text-amber-950" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}><Lock aria-hidden="true" className="h-3.5 w-3.5" /> Private note</button>
              <span className="min-w-0 flex-1 basis-40">{isNote ? "They never see this." : request.channel === "chat" ? "They see it at once in their chat. No email is sent." : "They get each message by email."}</span>
            </ChatComposer>
          )}
        </section>

        {request && (
          <aside aria-label="About this conversation" className={`space-y-4 p-5 lg:sticky lg:top-20 ${requestCardClass}`}>
            {isWaitingSupport(request.status) && <p className="text-sm"><WaitingSince date={request.updatedAt ?? request.createdAt} waiting /></p>}
            <dl className="space-y-4">
              <Fact label="Support number">{supportNumberText(request.number)}</Fact>
              <Fact label="Wants answers by">{request.channel === "chat" ? "Chat" : "Email"}</Fact>
              <Fact label="Email">{request.ownerEmail && <a href={`mailto:${request.ownerEmail}`} className={linkClass}>{request.ownerEmail}</a>}</Fact>
              <Fact label="About">{supportTopic(request.reason)}</Fact>
              <Fact label="First wrote">{request.createdAt && formatOrderDateOnly(new Date(request.createdAt))}</Fact>
            </dl>
            <HandledBy request={request} writable={writable} onChanged={load} />
            {request.ownerId && <EarlierSupport key={request.ownerId} ownerId={request.ownerId} without={request.id} />}
          </aside>
        )}
      </div>
    </div>
  );
}
