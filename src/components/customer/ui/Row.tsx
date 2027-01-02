"use client";

import {useCallback, useEffect, useRef, useState, type ReactNode} from "react";
import Link from "next/link";
import {ChevronLeft, ChevronRight} from "lucide-react";

const arrow = "hidden h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-slate-900 transition hover:bg-stone-200 disabled:text-slate-300 disabled:hover:bg-stone-100 md:flex";

interface RowProps {
  /* Without one, `label` names the row for screen readers. */
  title?: string;
  label?: string;
  note?: string;
  /* Where "See all" leads, or what it does on this page. */
  href?: string;
  /* Instead of the title, which then only names the row. */
  heading?: ReactNode;
  onSeeAll?: () => void;
  /* Cards without an edge of their own fade out where the row ends. */
  fades?: boolean;
  className?: string;
  children: ReactNode;
}

const seeAll = "rounded-full px-2 py-1.5 text-sm font-semibold text-slate-900 hover:bg-stone-100";

/** Cards side by side: swiped on a phone, moved with the arrows on a computer. */
export function Row({title, label, note, href, heading, onSeeAll, fades = false, className = "gap-4", children}: RowProps) {
  const list = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const [more, setMore] = useState({before: false, after: false});

  const look = useCallback(() => {
    const box = list.current;
    if (!box) return;
    const before = box.scrollLeft > 4;
    const after = box.scrollLeft + box.clientWidth < box.scrollWidth - 4;
    setMore((last) => last.before === before && last.after === after ? last : {before, after});
  }, []);

  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const sizes = new ResizeObserver(look);
    sizes.observe(box);
    /* The browser keeps the card it stopped at in place, so cards that arrive later
       in front of it would push the row to its end. */
    const cards = new MutationObserver(() => {
      if (!moved.current) box.scrollLeft = 0;
      look();
    });
    const use = () => { moved.current = true; };
    const uses = ["pointerdown", "wheel", "keydown", "focusin"] as const;
    uses.forEach((name) => box.addEventListener(name, use, {passive: true}));
    cards.observe(box, {childList: true});
    return () => {
      sizes.disconnect();
      cards.disconnect();
      uses.forEach((name) => box.removeEventListener(name, use));
    };
  }, [look]);

  const move = (side: 1 | -1) => {
    moved.current = true;
    list.current?.scrollBy({left: side * list.current.clientWidth * 0.85, behavior: "smooth"});
  };
  const arrows = (more.before || more.after) && (
    <>
      <button type="button" onClick={() => move(-1)} disabled={!more.before} aria-label="Show the ones before" className={arrow}><ChevronLeft className="h-5 w-5" /></button>
      <button type="button" onClick={() => move(1)} disabled={!more.after} aria-label="Show the next ones" className={arrow}><ChevronRight className="h-5 w-5" /></button>
    </>
  );

  return (
    <section aria-label={title ?? label} className={title ? "" : "flex items-center gap-2"}>
      {title && (
        <div className={`mb-3 flex justify-between gap-4 ${heading ? "items-center" : "items-end"}`}>
          {heading ?? (
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold tracking-tight text-slate-900 md:text-2xl">{title}</h2>
              {note && <p className="mt-0.5 text-sm text-slate-600">{note}</p>}
            </div>
          )}
          <div className="flex shrink-0 items-center gap-2">
            {href && <Link href={href} className={`${seeAll} ${heading ? "hidden md:block" : ""}`}>See all</Link>}
            {onSeeAll && <button type="button" onClick={onSeeAll} className={seeAll}>See all</button>}
            {arrows}
          </div>
        </div>
      )}
      {/* Space around the cards, or the row cuts off their edges and shadows. */}
      <div ref={list} onScroll={look} className={`-mx-4 -my-3 flex min-w-0 snap-x scroll-px-4 overflow-x-auto px-4 py-3 scrollbar-hide ${title ? "md:-mx-3 md:scroll-px-3 md:px-3" : "flex-1 md:mx-0 md:scroll-px-0 md:px-0"} ${fades && more.after ? "md:[mask-image:linear-gradient(to_right,black_calc(100%-40px),transparent)]" : ""} ${className}`}>{children}</div>
      {!title && arrows}
    </section>
  );
}
