"use client";

import {useEffect, useRef, useState, type ReactNode} from "react";
import {createPortal} from "react-dom";
import {motion, useReducedMotion} from "framer-motion";
import {X} from "lucide-react";
import {useDialogKeys} from "@/hooks/useDialogKeys";

const TITLE_IS_GONE = 72;

interface DialogProps {
  title: string;
  onClose: () => void;
  /* Above the title, from edge to edge, such as a map. */
  top?: ReactNode;
  /* Stays in view below what scrolls. */
  buttons?: ReactNode;
  /* Room for two columns on a computer. */
  wide?: boolean;
  /* For a pop-up that writes its title itself. It then comes back at the top once it has scrolled away. */
  ownTitle?: boolean;
  /* Another value starts at the top again. */
  page?: string;
  children: ReactNode;
}

/** A pop-up in the middle of a computer's screen, and from the bottom of a phone's. */
export function Dialog({title, onClose, top, buttons, wide = false, ownTitle = false, page, children}: DialogProps) {
  const panel = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const [scrolledOn, setScrolledOn] = useState("");
  const bar = ownTitle && scrolledOn === (page ?? "top");
  useDialogKeys(panel, onClose);

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  /* Below the questions of ConfirmationContext. */
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6">
      <motion.div aria-hidden="true" onClick={onClose} initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} className="absolute inset-0 bg-slate-950/50" />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        initial={still ? {opacity: 0} : {opacity: 0, y: 40}}
        animate={{opacity: 1, y: 0}}
        exit={still ? {opacity: 0} : {opacity: 0, y: 40}}
        transition={{duration: 0.22, ease: "easeOut"}}
        className={`relative flex max-h-[92dvh] w-full ${wide ? "max-w-[920px]" : ownTitle ? "max-w-[580px]" : "max-w-[520px]"} flex-col overflow-hidden rounded-t-3xl bg-white text-slate-900 shadow-2xl outline-none sm:rounded-3xl`}
      >
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-900 shadow-md ring-1 ring-black/5 outline-none transition hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-orange-600"><X className="h-5 w-5" /></button>
        {ownTitle && <div aria-hidden="true" className={`absolute inset-x-0 top-0 z-10 flex h-[72px] items-center border-b border-slate-200/70 bg-white pl-5 pr-16 transition-opacity duration-200 sm:pl-7 ${bar ? "" : "pointer-events-none opacity-0"}`}><p className="truncate text-lg font-bold tracking-tight">{title}</p></div>}
        <div key={page} onScroll={ownTitle ? (event) => setScrolledOn(event.currentTarget.scrollTop > TITLE_IS_GONE ? page ?? "top" : "") : undefined} className="min-h-0 flex-1 overflow-y-auto">
          {top}
          <div className="px-5 pb-6 pt-5 sm:px-7">
            {!ownTitle && <h2 className={`text-balance text-2xl font-bold leading-8 tracking-tight ${top ? "" : "pr-12"}`}>{title}</h2>}
            {children}
          </div>
        </div>
        {buttons && <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200/70 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:justify-end sm:px-7">{buttons}</div>}
      </motion.div>
    </div>,
    document.body,
  );
}

const button = "flex h-12 items-center justify-center rounded-full px-6 text-[15px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2 disabled:opacity-50";
export const mainButton = `${button} bg-orange-700 text-white hover:bg-orange-800`;
export const quietButton = `${button} bg-stone-200/70 text-slate-900 hover:bg-stone-200`;
