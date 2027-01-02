"use client";

import {Suspense, useCallback, useEffect, useRef, useState} from "react";
import Image from "next/image";
import {useSearchParams} from "next/navigation";
import {ArrowLeft, ChevronRight, History, Mail, MessageCirclePlus} from "lucide-react";
import {StorePagination} from "@/components/store/StorePagination";
import {focusRing} from "@/components/store/StoreFormFields";
import {ChatComposer} from "@/components/support/chat/ChatComposer";
import {ChatLoading, ChatMessages} from "@/components/support/chat/ChatMessages";
import {NewQuestion} from "@/components/support/NewQuestion";
import {supportNumberText, supportTopic} from "@/config/supportStatus";
import {PAGE_SIZE, usePagedList} from "@/hooks/usePagedList";
import {useSupportChat} from "@/hooks/useSupportChat";
import {auth} from "@/lib/firebase";
import {accountSupportClientService as support, type OwnConversation, type OwnConversationMessages, type OwnConversationsView} from "@/services/support/accountSupportClientService";
import type {ChatLine} from "@/utils/chat";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const cardClass = "overflow-hidden rounded-3xl border border-slate-200/80 bg-white";
const plainButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`;

const linesOf = ({messages}: OwnConversationMessages): ChatLine[] =>
  messages.map(({id, fromLia, message, createdAt}) => ({id, side: fromLia ? "theirs" : "mine", sender: "", text: message, at: createdAt}));

const standing = ({closed, channel, lastMessage}: OwnConversation) => closed ? "Done" : lastMessage.fromLia ? `LIA answered${channel === "email" ? " by email" : ""}` : "Waiting for LIA";

/** One conversation with LIA. What LIA finished, or answers by email, can only be read here. */
function Conversation({id, known, onNew}: {id: string; /** From the list, to show at once. */ known: OwnConversation | undefined; onNew: () => void}) {
  const [text, setText] = useState("");
  const {chat, lines, failed, load, write, retry} = useSupportChat({requestId: id, live: known?.channel !== "email", fetchChat: support.getOwnConversation, linesOf});
  const conversation = chat?.conversation ?? known;
  const save = (message: string) => support.sendOwnMessage(id, message);
  const email = auth.currentUser?.email;

  const send = () => {
    const message = text.trim();
    setText("");
    void write(message, "mine", () => save(message));
  };

  return (
    <section aria-label={`Conversation ${supportNumberText(conversation?.number ?? null)} with LIA Support`} className={`flex h-[min(40rem,calc(100dvh-16rem))] min-h-96 flex-col md:h-[min(40rem,calc(100dvh-14rem))] ${cardClass}`}>
      <header className="flex shrink-0 items-center gap-3 border-b border-slate-200/80 px-4 py-3">
        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50"><Image src="/brand/lia-logo-transparent-256.png" alt="" width={48} height={32} className="h-auto w-8 object-contain" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-slate-900">LIA Support</h2>
          {conversation && <p className="truncate text-sm text-slate-600">{[supportNumberText(conversation.number), supportTopic(conversation.reason)].filter(Boolean).join(" · ")}</p>}
        </div>
        {conversation?.closed && <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-800">Done</span>}
      </header>
      {failed && (
        <div role="alert" className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-800">
          {chat ? "The newest messages didn’t load." : "This conversation didn’t load."}
          <button type="button" onClick={() => void load()} className={`rounded-lg px-2 py-1 font-semibold underline underline-offset-2 ${focusRing}`}>Try again</button>
        </div>
      )}
      {chat || lines.length > 0 ? <ChatMessages lines={lines} face={{lia: true}} onRetry={(line) => retry(line, (item) => save(item.text))} /> : failed ? <div className="flex-1 bg-slate-50" /> : <ChatLoading />}
      {conversation?.closed ? (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 p-4">
          <p role="status" className="text-sm text-slate-700">LIA marked this as done. It stays in your support history.</p>
          <button type="button" onClick={onNew} className={plainButton}><MessageCirclePlus aria-hidden="true" className="h-4 w-4" /> Ask something new</button>
        </div>
      ) : conversation?.channel === "email" ? (
        <p className="flex shrink-0 items-start gap-2.5 border-t border-slate-200/80 p-4 text-sm text-slate-700"><Mail aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-orange-700" /> <span className="min-w-0 [overflow-wrap:anywhere]">LIA answers this by email{email && ` at ${email}`}. Reply to that email to add something.</span></p>
      ) : conversation && (
        <ChatComposer label="Message to LIA Support" placeholder="Write a message" value={text} onChange={setText} onSend={send} />
      )}
    </section>
  );
}

const useConversations = (view: OwnConversationsView) => usePagedList(useCallback(async (cursor?: string) => {
  const {conversations, nextCursor} = await support.getOwnConversations(view, cursor);
  return {items: conversations, nextCursor};
}, [view]));

/** Conversations to open, with their numbers. */
function ConversationList({list, without, onOpen}: {list: ReturnType<typeof useConversations>; without?: string; onOpen: (id: string) => void}) {
  const {items, rows, page, hasNext, loading, goToPage} = list;
  return (
    <>
      <ul className={`divide-y divide-slate-100 ${cardClass}`}>
        {rows.filter(({id}) => id !== without).map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => onOpen(item.id)} className="group flex w-full items-center gap-3 px-4 py-3.5 text-left outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900">{[supportNumberText(item.number), supportTopic(item.reason)].filter(Boolean).join(" · ")}</span>
                <span className="mt-0.5 block truncate text-sm text-slate-600">{item.lastMessage.fromLia ? "LIA: " : ""}{item.lastMessage.text}</span>
                <span className="mt-1 block text-xs text-slate-600">{standing(item)}{item.createdAt && ` · ${formatOrderDateOnly(new Date(item.createdAt))}`}</span>
              </span>
              <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
            </button>
          </li>
        ))}
      </ul>
      {(page > 1 || hasNext) && <StorePagination label="Pages of conversations" page={page} pageSize={PAGE_SIZE} visibleCount={rows.length} totalCount={list.hasMore ? null : items.length} hasNext={hasNext} disabled={loading} onPrevious={() => void goToPage(page - 1)} onNext={() => void goToPage(page + 1)} />}
    </>
  );
}

const Loading = () => <div role="status" aria-label="Loading your messages" className={`h-96 animate-pulse bg-slate-100 motion-reduce:animate-none ${cardClass}`} />;

function Failed({onRetry}: {onRetry: () => void}) {
  return (
    <div role="alert" className={`flex flex-wrap items-center justify-between gap-3 p-5 ${cardClass}`}>
      <p className="text-sm font-medium text-slate-800">Your messages didn’t load. Check your internet and try again.</p>
      <button type="button" onClick={onRetry} className={plainButton}>Try again</button>
    </div>
  );
}

/** What LIA finished, to read again. In a pop-up it has no way back, and the pop-up has the title. */
export function SupportHistory({onBack, onNew}: {onBack?: () => void; onNew: () => void}) {
  const list = useConversations("history");
  const [chosen, setChosen] = useState("");
  const {items, loading, failed} = list;

  return (
    <div className="space-y-4">
      {(onBack || chosen) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {onBack && <h2 className="text-lg font-semibold text-slate-900">Support history</h2>}
          <button type="button" onClick={chosen ? () => setChosen("") : onBack} className={plainButton}><ArrowLeft aria-hidden="true" className="h-4 w-4" /> {chosen ? "All history" : "Back to support"}</button>
        </div>
      )}
      {chosen ? <Conversation key={chosen} id={chosen} known={items.find(({id}) => id === chosen)} onNew={onNew} />
        : items.length > 0 ? <ConversationList list={list} onOpen={setChosen} />
        : loading ? <Loading />
        : failed ? <Failed onRetry={() => void list.reload()} />
        : (
          <div className={`px-6 py-12 text-center ${cardClass}`}>
            <p className="font-semibold text-slate-900">Nothing here yet</p>
            <p className="mt-1 text-sm text-slate-600">Questions move here once LIA marks them as done.</p>
          </div>
        )}
    </div>
  );
}

/** What is still open: the newest one, and the others below it. Without any, a new question. */
function OpenSupport({asking, chosen, onChoose, onAsk, onStopAsking, onHistory}: {asking: boolean; chosen: string; onChoose: (id: string) => void; onAsk: () => void; onStopAsking: () => void; onHistory: () => void}) {
  const topRef = useRef<HTMLDivElement>(null);
  const list = useConversations("open");
  const {items, rows, page, loading, failed} = list;

  /* The one with the latest news, chosen once: another one must not take its place while someone writes. */
  const latest = items.reduce<OwnConversation | null>((best, item) => !best || (item.updatedAt ?? "") > (best.updatedAt ?? "") ? item : best, null);
  useEffect(() => {
    if (!chosen && latest) queueMicrotask(() => onChoose(latest.id));
  }, [chosen, latest, onChoose]);
  const openId = chosen || latest?.id;
  const show = (id: string) => {
    onChoose(id);
    topRef.current?.scrollIntoView({block: "start"});
  };

  const others = rows.some(({id}) => id !== openId) || page > 1;
  return (
    <div ref={topRef} className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap justify-end gap-3">
        {!asking && openId && <button type="button" onClick={onAsk} className={`max-sm:flex-1 ${plainButton}`}><MessageCirclePlus aria-hidden="true" className="h-4 w-4" /> New question</button>}
        <button type="button" onClick={onHistory} className={`max-sm:flex-1 ${plainButton}`}><History aria-hidden="true" className="h-4 w-4" /> Support history</button>
      </div>
      {asking || (!openId && !loading && !failed)
        ? <NewQuestion onCancel={openId ? onStopAsking : undefined} onStarted={(id) => { void list.reload(); show(id); }} />
        : openId ? <Conversation key={openId} id={openId} known={items.find(({id}) => id === openId)} onNew={onAsk} />
        : loading ? <Loading /> : <Failed onRetry={() => void list.reload()} />}
      {others && (
        <section aria-labelledby="other-conversations" className="space-y-3 pt-2">
          <h2 id="other-conversations" className="font-semibold text-slate-900">Your other open questions</h2>
          <ConversationList list={list} without={openId} onOpen={show} />
        </section>
      )}
    </div>
  );
}

function SupportPages({linked}: {linked: string}) {
  const [screen, setScreen] = useState<"open" | "ask" | "history">("open");
  const [chosen, setChosen] = useState(linked);
  const ask = () => setScreen("ask");
  const choose = useCallback((id: string) => { setChosen(id); setScreen("open"); }, []);
  /* What was finished meanwhile is in the history, so look again which one is open. */
  const leaveHistory = () => { setChosen(""); setScreen("open"); };

  return screen === "history"
    ? <SupportHistory onBack={leaveHistory} onNew={ask} />
    : <OpenSupport asking={screen === "ask"} chosen={chosen} onChoose={choose} onAsk={ask} onStopAsking={() => setScreen("open")} onHistory={() => setScreen("history")} />;
}

function LinkedSupport() {
  /* A notification opens its own chat. */
  const linked = useSearchParams().get("chat") ?? "";
  return <SupportPages key={linked} linked={linked} />;
}

/** Someone's conversations with LIA, by chat or email: on the store, driver and customer sites. */
export function SupportChat() {
  return <Suspense fallback={<Loading />}><LinkedSupport /></Suspense>;
}
