"use client";

import {useCallback, useEffect, useRef, useState, type FormEvent} from "react";
import Image from "next/image";
import {ChevronRight, LoaderCircle, MessageCirclePlus} from "lucide-react";
import {StorePagination} from "@/components/store/StorePagination";
import {FormCard, FormField, focusRing, inputClass} from "@/components/store/StoreFormFields";
import {ChatComposer} from "@/components/support/chat/ChatComposer";
import {ChatLoading, ChatMessages} from "@/components/support/chat/ChatMessages";
import {SUPPORT_TOPICS, supportTopic} from "@/config/supportStatus";
import {PAGE_SIZE, usePagedList} from "@/hooks/usePagedList";
import {useSupportChat} from "@/hooks/useSupportChat";
import {accountSupportClientService as support, type AccountSupportReason, type OwnConversation, type OwnConversationMessages} from "@/services/support/accountSupportClientService";
import type {ChatLine} from "@/utils/chat";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const cardClass = "overflow-hidden rounded-3xl border border-slate-200/80 bg-white";
const plainButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`;

const linesOf = ({messages}: OwnConversationMessages): ChatLine[] =>
  messages.map(({id, fromLia, message, createdAt}) => ({id, side: fromLia ? "theirs" : "mine", sender: "", text: message, at: createdAt}));

const standing = ({closed, lastMessage}: OwnConversation) => closed ? "Finished" : lastMessage.fromLia ? "LIA answered" : "Waiting for LIA";

/** One conversation with LIA. */
function Conversation({conversation}: {conversation: OwnConversation}) {
  const [text, setText] = useState("");
  const {chat, lines, failed, load, write, retry} = useSupportChat({requestId: conversation.id, live: true, fetchChat: support.getOwnConversation, linesOf});
  const {closed, reason} = chat?.conversation ?? conversation;
  const save = (message: string) => support.sendOwnMessage(conversation.id, message);

  const send = () => {
    const message = text.trim();
    setText("");
    void write(message, "mine", () => save(message));
  };

  return (
    <section aria-label={`Conversation with LIA Support about ${supportTopic(reason).toLowerCase()}`} className={`flex h-[min(40rem,calc(100dvh-16rem))] md:h-[min(40rem,calc(100dvh-14rem))] min-h-96 flex-col ${cardClass}`}>
      <header className="flex shrink-0 items-center gap-3 border-b border-slate-200/80 px-4 py-3">
        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50"><Image src="/brand/lia-logo-transparent-256.png" alt="" width={48} height={32} className="h-auto w-8 object-contain" /></span>
        <div className="min-w-0">
          <h2 className="font-semibold text-slate-900">LIA Support</h2>
          <p className="truncate text-sm text-slate-600">{supportTopic(reason)}</p>
        </div>
      </header>
      {failed && (
        <div role="alert" className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-800">
          {chat ? "The newest messages didn’t load." : "This conversation didn’t load."}
          <button type="button" onClick={() => void load()} className={`rounded-lg px-2 py-1 font-semibold underline underline-offset-2 ${focusRing}`}>Try again</button>
        </div>
      )}
      {chat || lines.length > 0 ? <ChatMessages lines={lines} face={{lia: true}} onRetry={(id) => retry(id, (line) => save(line.text))} /> : failed ? <div className="flex-1 bg-slate-50" /> : <ChatLoading />}
      <ChatComposer label="Message to LIA Support" placeholder="Write a message" value={text} onChange={setText} onSend={send}>
        {closed && <span>LIA marked this as finished. Write here to open it again.</span>}
      </ChatComposer>
    </section>
  );
}

/** Starts a conversation: what it is about, and the first message. */
function NewQuestion({first, onStarted, onCancel}: {first: boolean; onStarted: (id: string) => Promise<void>; onCancel: () => void}) {
  const [reason, setReason] = useState<AccountSupportReason | "">("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!reason) return setError("Choose what it is about.");
    if (message.trim().length < 10) return setError("Tell us a little more, in at least 10 letters.");
    setBusy(true);
    setError("");
    try {
      const {requestId} = await support.create({reason, message: message.trim()});
      await onStarted(requestId);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Your message wasn’t sent. Please try again.");
      setBusy(false);
    }
  };

  return (
    <FormCard title={first ? "Write to LIA" : "New question"} description="LIA answers you here, and by email.">
      <form noValidate onSubmit={(event) => void submit(event)} className="space-y-5">
        <FormField id="support-reason" label="What is it about?">
          {(control) => (
            <select {...control} value={reason} onChange={(event) => { setReason(event.target.value as AccountSupportReason); setError(""); }} className={inputClass}>
              <option value="" disabled>Choose one</option>
              {SUPPORT_TOPICS.map(({value, label}) => <option key={value} value={value}>{label}</option>)}
            </select>
          )}
        </FormField>
        <FormField id="support-message" label="Your message">
          {(control) => <textarea {...control} rows={5} maxLength={2000} value={message} onChange={(event) => { setMessage(event.target.value); setError(""); }} placeholder="What happened, and what do you need?" className={`${inputClass} !h-auto py-3`} />}
        </FormField>
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className={`inline-flex h-11 items-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
            {busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {busy ? "Sending…" : "Send"}
          </button>
          {!first && <button type="button" disabled={busy} onClick={onCancel} className={plainButton}>Cancel</button>}
        </div>
      </form>
    </FormCard>
  );
}

/** A store's or driver's conversations with LIA: the newest one open, the others below it. */
export function SupportChat() {
  const [chosen, setChosen] = useState("");
  const [asking, setAsking] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const list = usePagedList(useCallback(async (cursor?: string) => {
    const {conversations, nextCursor} = await support.getOwnConversations(cursor);
    return {items: conversations, nextCursor};
  }, []));
  const {items, rows, page, loading, failed, hasNext, goToPage, reload} = list;

  /* The one with the latest news, chosen once: another one must not take its place while someone writes. */
  const latest = items.reduce<OwnConversation | null>((best, item) => !best || (item.updatedAt ?? "") > (best.updatedAt ?? "") ? item : best, null);
  useEffect(() => {
    if (!chosen && latest) queueMicrotask(() => setChosen(latest.id));
  }, [chosen, latest]);
  const open = items.find(({id}) => id === chosen) ?? latest;
  const others = rows.filter(({id}) => id !== open?.id);

  const show = (id: string) => {
    setChosen(id);
    setAsking(false);
    topRef.current?.scrollIntoView({block: "start"});
  };

  if (items.length === 0 && loading) return <div role="status" aria-label="Loading your messages" className={`h-96 animate-pulse bg-slate-100 motion-reduce:animate-none ${cardClass}`} />;
  if (items.length === 0 && failed) return (
    <div role="alert" className={`flex flex-wrap items-center justify-between gap-3 p-5 ${cardClass}`}>
      <p className="text-sm font-medium text-slate-800">Your messages didn’t load. Check your internet and try again.</p>
      <button type="button" onClick={() => void reload()} className={plainButton}>Try again</button>
    </div>
  );

  return (
    <div ref={topRef} className="scroll-mt-20 space-y-4">
      {asking || !open
        ? <NewQuestion first={!open} onCancel={() => setAsking(false)} onStarted={async (id) => { await reload(); show(id); }} />
        : (
          <>
            <Conversation key={open.id} conversation={open} />
            <button type="button" onClick={() => setAsking(true)} className={`w-full sm:w-auto ${plainButton}`}><MessageCirclePlus aria-hidden="true" className="h-4 w-4" /> Ask about something else</button>
          </>
        )}

      {(others.length > 0 || page > 1) && (
        <section aria-labelledby="other-conversations" className="space-y-3 pt-2">
          <h2 id="other-conversations" className="font-semibold text-slate-900">Your other conversations</h2>
          <ul className={`divide-y divide-slate-100 ${cardClass}`}>
            {others.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => show(item.id)} className="group flex w-full items-center gap-3 px-4 py-3.5 text-left outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900">{supportTopic(item.reason)}</span>
                    <span className="mt-0.5 block truncate text-sm text-slate-600">{item.lastMessage.fromLia ? "LIA: " : ""}{item.lastMessage.text}</span>
                    <span className="mt-1 block text-xs text-slate-500">{standing(item)}{item.createdAt && ` · ${formatOrderDateOnly(new Date(item.createdAt))}`}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
                </button>
              </li>
            ))}
          </ul>
          {(page > 1 || hasNext) && <StorePagination label="Pages of conversations" page={page} pageSize={PAGE_SIZE} visibleCount={rows.length} totalCount={list.hasMore ? null : items.length} hasNext={hasNext} disabled={loading} onPrevious={() => void goToPage(page - 1)} onNext={() => void goToPage(page + 1)} />}
        </section>
      )}
    </div>
  );
}
