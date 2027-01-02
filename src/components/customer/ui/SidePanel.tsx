"use client";

import {createContext, useContext, useEffect, useRef, type ComponentProps, type ReactNode} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {AnimatePresence, motion, useReducedMotion} from "framer-motion";
import {X} from "lucide-react";
import {useDialogKeys} from "@/hooks/useDialogKeys";

/* What can open at the side of a page, as `?cart=open`. */
const SIDES = ["cart", "notifications"] as const;
export type Side = typeof SIDES[number];

/* True around the pages that can show them. */
export const HasSidePanels = createContext(false);

/* This page with one of them, or with none. */
const address = (side?: Side) => {
  const query = new URLSearchParams(window.location.search);
  SIDES.forEach((name) => query.delete(name));
  if (side) query.set(side, "open");
  return `${window.location.pathname}${query.size ? `?${query}` : ""}`;
};
const isOpen = (side: Side) => new URLSearchParams(window.location.search).get(side) === "open";

/** Shows it over this page. It is in the address, so Back closes it. */
export function openSide(side: Side): void {
  if (isOpen(side)) return;
  /* In place of the other one, so that closing still goes back to the page. */
  if (SIDES.some(isOpen)) window.history.replaceState(window.history.state?.openedSide ? {openedSide: side} : null, "", address(side));
  else window.history.pushState({openedSide: side}, "", address(side));
}

export function closeSide(side: Side): void {
  if (window.history.state?.openedSide === side) window.history.back();
  else window.history.replaceState(null, "", address());
}

/** For something else at the top that is used while one is open. */
export function hideSides(): void {
  if (SIDES.some(isOpen)) window.history.replaceState(null, "", address());
}

/** A link that opens it here, and closes it again. In a new tab, its own address leads to a page with it open. */
export function SideLink({side, ...props}: {side: Side} & Omit<ComponentProps<typeof Link>, "href" | "onClick">) {
  const here = useContext(HasSidePanels);
  return (
    <Link
      {...props}
      href={`/${side}`}
      onClick={(event) => {
        if (!here || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (isOpen(side)) closeSide(side);
        else openSide(side);
      }}
    />
  );
}

interface PanelProps {
  side: Side;
  /* Names it for screen readers. */
  label: string;
  closeLabel: string;
  /* On a computer it starts below the top of the page, which can still be used. */
  belowTop?: boolean;
  children: ReactNode;
}

function Panel({side, label, closeLabel, belowTop = false, children}: PanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const close = () => closeSide(side);
  useDialogKeys(panel, close);

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  const away = still ? {opacity: 0} : {x: "100%"};
  /* Below the pop-ups it can open, such as the address. */
  return (
    <div className={`fixed inset-0 z-[80] flex justify-end overflow-hidden ${belowTop ? "md:top-[69px]" : ""}`}>
      <motion.div aria-hidden="true" onClick={close} initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} className={`absolute inset-0 bg-slate-950/40 ${belowTop ? "md:bg-white/60" : ""}`} />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal={!belowTop}
        aria-label={label}
        tabIndex={-1}
        initial={away}
        animate={still ? {opacity: 1} : {x: 0}}
        exit={away}
        transition={{duration: 0.25, ease: "easeOut"}}
        className={`relative flex h-dvh w-full flex-col overflow-y-auto bg-white pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-slate-900 shadow-2xl outline-none ${belowTop ? "sm:max-w-[480px] md:h-full md:rounded-tl-2xl md:border-l md:border-slate-200" : "sm:max-w-[440px]"}`}
      >
        <button type="button" onClick={close} aria-label={closeLabel} className="ml-3 mt-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full outline-none transition hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-orange-600"><X className="h-6 w-6" /></button>
        {children}
      </motion.div>
    </div>
  );
}

/** Slides in from the right while it is open. */
export function SidePanel(props: PanelProps) {
  const open = useSearchParams().get(props.side) === "open";
  return <AnimatePresence>{open && <Panel {...props} />}</AnimatePresence>;
}
