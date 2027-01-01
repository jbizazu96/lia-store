"use client";

import {useLayoutEffect, useRef, type ReactNode} from "react";
import {ArrowUp} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

const LONGEST = 2000;

interface ChatComposerProps {
  /** Names the box for screen readers. */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  /** A private note, in its own color. */
  note?: boolean;
  /** Below the box, such as how the answer arrives. */
  children?: ReactNode;
}

/** The box at the bottom of a chat. It grows with the message. */
export function ChatComposer({label, placeholder, value, onChange, onSend, note = false, children}: ChatComposerProps) {
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const ready = value.trim().length > 0;

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight}px`;
  }, [value]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) onSend();
        boxRef.current?.focus();
      }}
      className="shrink-0 border-t border-slate-200/80 bg-white p-3 sm:px-4"
    >
      <div className={`flex items-end gap-2 rounded-[1.75rem] border py-1.5 pl-4 pr-1.5 transition-colors focus-within:ring-2 ${note ? "border-amber-400 bg-amber-50 focus-within:ring-amber-200" : "border-slate-200 bg-white focus-within:border-orange-500 focus-within:ring-orange-100"}`}>
        <textarea
          ref={boxRef}
          rows={1}
          aria-label={label}
          maxLength={LONGEST}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            /* On phones Enter starts a new line, as in other chats. */
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || !window.matchMedia("(pointer: fine)").matches) return;
            event.preventDefault();
            if (ready) onSend();
          }}
          className="max-h-40 min-h-11 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-2.5 text-base leading-6 text-slate-900 outline-none placeholder:text-slate-500"
        />
        <button type="submit" disabled={!ready} aria-label={note ? "Save note" : "Send"} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-colors disabled:bg-slate-200 disabled:text-slate-500 ${note ? "bg-slate-800 hover:bg-slate-900" : "bg-orange-600 hover:bg-orange-700"} ${focusRing}`}>
          <ArrowUp aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
      {(children || value.length > LONGEST - 200) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-slate-600">
          {children}
          {value.length > LONGEST - 200 && <span className="ml-auto tabular-nums">{LONGEST - value.length} letters left</span>}
        </div>
      )}
    </form>
  );
}
