"use client";

import {useEffect, useRef} from "react";
import Image from "next/image";
import {Lock, RotateCw} from "lucide-react";
import {chatDays, type ChatGroup, type ChatLine} from "@/utils/chat";
import {formatOrderTime} from "@/utils/orderDisplay";

interface ChatMessagesProps {
  lines: ChatLine[];
  /** Beside what the other side writes: LIA's logo, or the first letter of a name. */
  face: {lia: true} | {name: string};
  /** When the other side last looked. Leave out when that isn't known. */
  seenAt?: number;
  onRetry: (id: string) => void;
}

const BUBBLES: Record<ChatGroup["side"], string> = {
  mine: "rounded-3xl rounded-br-lg bg-orange-700 text-white",
  theirs: "rounded-3xl rounded-bl-lg border border-slate-200/80 bg-white text-slate-900",
  note: "rounded-3xl rounded-br-lg border border-dashed border-amber-400 bg-amber-50 text-amber-950",
};

function Face({face}: {face: ChatMessagesProps["face"]}) {
  return (
    <span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold uppercase ${"lia" in face ? "border border-slate-200/80 bg-white" : "bg-orange-100 text-orange-800"}`}>
      {"lia" in face ? <Image src="/brand/lia-logo-transparent-256.png" alt="" width={32} height={22} className="h-auto w-6 object-contain" /> : face.name.trim().charAt(0) || "?"}
    </span>
  );
}

function Group({group, face, seen, onRetry}: {group: ChatGroup; face: ChatMessagesProps["face"]; seen: string; onRetry: (id: string) => void}) {
  const {side, sender, lines} = group;
  const theirs = side === "theirs";
  const last = lines[lines.length - 1];
  const time = last.at ? formatOrderTime(new Date(last.at)) : "";
  const failed = lines.filter(({state}) => state === "failed");

  return (
    <li className={`flex items-end gap-2 ${theirs ? "" : "justify-end"}`}>
      {theirs && <Face face={face} />}
      <div className={`flex min-w-0 max-w-[85%] flex-col gap-1 sm:max-w-[75%] ${theirs ? "items-start" : "items-end"}`}>
        {(sender || side === "note") && (
          <p className="flex items-center gap-1 px-2 text-xs font-medium text-slate-600">
            {side === "note" && <Lock aria-hidden="true" className="h-3 w-3 shrink-0" />}
            {side === "note" ? `Private note${sender ? ` by ${sender}` : ""}` : sender}
          </p>
        )}
        {lines.map((line) => (
          <p key={line.id} className={`max-w-full whitespace-pre-wrap break-words px-4 py-2.5 text-[15px] leading-6 [overflow-wrap:anywhere] ${BUBBLES[side]} ${line.state ? "opacity-70" : ""}`}>{line.text}</p>
        ))}
        {failed.length > 0 ? (
          <p role="alert" className="flex items-center gap-1.5 px-2 text-xs font-medium text-red-700">
            Not sent.
            <button type="button" onClick={() => failed.forEach(({id}) => onRetry(id))} className="inline-flex min-h-6 items-center gap-1 rounded font-semibold underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-orange-500"><RotateCw aria-hidden="true" className="h-3 w-3" /> Try again</button>
          </p>
        ) : (
          <p className="px-2 text-xs tabular-nums text-slate-500">{last.state === "sending" ? "Sending…" : [time, seen].filter(Boolean).join(" · ")}</p>
        )}
      </div>
    </li>
  );
}

/** A conversation as bubbles: mine on the right, theirs on the left, newest at the bottom. */
export function ChatMessages({lines, face, seenAt, onRetry}: ChatMessagesProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const last = lines.at(-1);
  const days = chatDays(lines);
  /* "Seen" stands under the newest message they saw. */
  const seenLine = seenAt ? lines.findLast(({side, at}) => side === "mine" && at !== null && new Date(at).getTime() <= seenAt) : undefined;

  /* A new message comes into view, unless someone is reading further up. */
  useEffect(() => {
    const box = boxRef.current;
    if (box && (atEnd.current || last?.state === "sending")) box.scrollTop = box.scrollHeight;
  }, [lines.length, last?.id, last?.state]);

  return (
    <div
      ref={boxRef}
      role="log"
      aria-label="Messages"
      tabIndex={0}
      onScroll={({currentTarget: box}) => { atEnd.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80; }}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50 px-3 py-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-5"
    >
      {/* A short chat stands at the bottom, next to where someone writes. */}
      <div className="flex min-h-full flex-col justify-end gap-6">
        {days.map((day) => (
          <section key={day.key} aria-label={day.label}>
            <p aria-hidden="true" className="mb-4 text-center text-xs font-semibold text-slate-500">{day.label}</p>
            <ol className="space-y-4">
              {day.groups.map((group) => (
                <Group key={group.key} group={group} face={face} seen={seenLine && group.lines.at(-1)?.id === seenLine.id ? "Seen" : ""} onRetry={onRetry} />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

export function ChatLoading() {
  return (
    <div role="status" aria-label="Loading messages" className="flex min-h-0 flex-1 animate-pulse flex-col justify-end gap-4 bg-slate-50 p-5 motion-reduce:animate-none">
      <div className="h-16 w-3/5 rounded-3xl rounded-bl-lg bg-slate-200/70" />
      <div className="ml-auto h-12 w-1/2 rounded-3xl rounded-br-lg bg-orange-100" />
      <div className="h-12 w-2/5 rounded-3xl rounded-bl-lg bg-slate-200/70" />
    </div>
  );
}
