"use client";

import {useEffect, useId, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {Info} from "lucide-react";

const WORDS = {
  delivery: {
    title: "Delivery fee",
    text: "Delivery pricing is estimated from your store and delivery location. Eligible promotions, including free delivery, can reduce this fee.",
  },
  service: {
    title: "Service fee",
    text: "This fee helps LIA operate the marketplace, support customer service, and provide a reliable ordering experience.",
  },
  tax: {
    title: "Estimated tax",
    text: "This is an estimate from the items, the store, and where you get them. LIA calculates the tax again before you pay, so the final amount may be a little higher or lower.",
  },
} as const;

const WIDTH = 300;
const EDGE = 12;
const GAP = 10;

interface Place {
  left: number;
  width: number;
  arrow: number;
  top?: number;
  bottom?: number;
}

interface FeeInfoProps {
  type: keyof typeof WORDS;
  label: string;
  /* Shown beside the title, such as "$0.29". */
  amount?: string;
  className?: string;
}

/** A fee's name with an "i". Its explanation shows next to it while the mouse is there, or after a tap. */
export function FeeInfo({type, label, amount, className = "text-slate-600 hover:text-slate-900"}: FeeInfoProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const icon = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const byMouse = useRef(false);
  /* Back from the link: the next Tab goes on, instead of opening it again. */
  const wasRead = useRef(false);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [place, setPlace] = useState<Place | null>(null);
  const open = place !== null;
  const {title, text} = WORDS[type];

  const show = () => {
    clearTimeout(leaving.current);
    if (!icon.current) return;
    const at = icon.current.getBoundingClientRect();
    const width = Math.min(WIDTH, window.innerWidth - EDGE * 2);
    const middle = at.left + at.width / 2;
    const left = Math.min(Math.max(EDGE, middle - width / 3), window.innerWidth - width - EDGE);
    const below = window.innerHeight - at.bottom > 240;
    setPlace({left, width, arrow: middle - left, ...(below ? {top: at.bottom + GAP} : {bottom: window.innerHeight - at.top + GAP})});
  };
  const hide = () => {
    clearTimeout(leaving.current);
    setPlace(null);
  };
  /* Time to move the mouse onto the explanation. */
  const leave = () => {
    clearTimeout(leaving.current);
    leaving.current = setTimeout(() => setPlace(null), 150);
  };

  useEffect(() => () => clearTimeout(leaving.current), []);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!button.current?.contains(target) && !box.current?.contains(target)) setPlace(null);
    };
    /* Escape closes this first, and not the cart around it. */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setPlace(null);
    };
    const moved = () => setPlace(null);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", moved, true);
    window.addEventListener("resize", moved);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("scroll", moved, true);
      window.removeEventListener("resize", moved);
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        onPointerEnter={(event) => event.pointerType === "mouse" && show()}
        onPointerLeave={(event) => event.pointerType === "mouse" && leave()}
        onFocus={(event) => {
          if (!wasRead.current && event.currentTarget.matches(":focus-visible")) show();
          wasRead.current = false;
        }}
        onBlur={(event) => !box.current?.contains(event.relatedTarget) && hide()}
        onPointerDown={(event) => {
          byMouse.current = event.pointerType === "mouse";
        }}
        /* A tap or a key also closes it. With the mouse, moving away does. */
        onClick={(event) => open && (!byMouse.current || event.detail === 0) ? hide() : show()}
        onKeyDown={(event) => {
          const link = box.current?.querySelector("a");
          if (event.key !== "Tab" || event.shiftKey || !link) return;
          event.preventDefault();
          link.focus();
        }}
        className={`inline-flex items-center gap-1 rounded outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 ${className}`}
      >
        {label}
        <span ref={icon} className={`flex h-5 w-5 items-center justify-center rounded-full ${open ? "bg-stone-200 text-slate-900" : ""}`}><Info className="h-3.5 w-3.5" aria-hidden="true" /></span>
      </button>
      {place && createPortal(
        <div
          ref={box}
          id={id}
          role="tooltip"
          onPointerEnter={() => clearTimeout(leaving.current)}
          onPointerLeave={(event) => event.pointerType === "mouse" && leave()}
          style={{left: place.left, width: place.width, top: place.top, bottom: place.bottom}}
          className="fixed z-[200] rounded-xl bg-slate-900 px-4 py-3.5 text-left text-sm leading-5 text-white shadow-xl"
        >
          <span aria-hidden="true" style={{left: place.arrow - 6}} className={`absolute h-3 w-3 rotate-45 bg-slate-900 ${place.top === undefined ? "-bottom-1.5" : "-top-1.5"}`} />
          <p className="font-bold">{title}{amount && `: ${amount}`}</p>
          <p className="mt-0.5">{text}</p>
          {type === "tax" && (
            <a
              href="https://www.liamarketplace.com/taxes"
              target="_blank"
              rel="noopener noreferrer"
              onBlur={hide}
              onKeyDown={(event) => {
                if (event.key !== "Tab") return;
                event.preventDefault();
                wasRead.current = true;
                button.current?.focus();
              }}
              className="mt-1.5 inline-block rounded font-semibold underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Learn how taxes are calculated<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
