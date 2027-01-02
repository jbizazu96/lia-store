"use client";

import {useEffect, useId, useRef, useState} from "react";

/** Text that stops after a few lines, with "Read more" only when something is hidden. */
export function LongText({text, lines, className = ""}: {text: string; lines: 3 | 6; className?: string}) {
  const id = useId();
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);

  /* How much fits depends on the width. Opened, nothing is hidden, so the last answer stays. */
  useEffect(() => {
    const element = paragraph.current;
    if (!element || open) return;
    const watcher = new ResizeObserver(() => setLong(element.scrollHeight > element.clientHeight + 1));
    watcher.observe(element);
    return () => watcher.disconnect();
  }, [open, text]);

  return (
    <div>
      <p ref={paragraph} id={id} className={`whitespace-pre-line break-words text-[15px] leading-6 ${open ? "" : lines === 3 ? "line-clamp-3" : "line-clamp-6"} ${className}`}>{text}</p>
      {long && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="mt-1 rounded py-1 text-[15px] font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 outline-none hover:decoration-slate-900 focus-visible:ring-2 focus-visible:ring-orange-600">
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
