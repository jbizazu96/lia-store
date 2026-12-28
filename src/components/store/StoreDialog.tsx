"use client";

import {useEffect, useId, useRef, type ReactNode} from "react";

interface StoreDialogProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  actions: ReactNode;
  onClose: () => void;
  /** Set to false for forms, so a stray tap outside does not lose what was typed. */
  closeOnOutsideTap?: boolean;
}

/** Centered store pop-up. Closes on Escape or a tap outside. */
export function StoreDialog({title, icon, children, actions, onClose, closeOnOutsideTap = true}: StoreDialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement;
    if (!panelRef.current?.contains(previous)) panelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 print:hidden" onClick={closeOnOutsideTap ? onClose : undefined}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="my-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl outline-none"
      >
        {icon && <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-orange-50 text-orange-600">{icon}</div>}
        <h2 id={titleId} className="text-lg font-bold text-slate-900">{title}</h2>
        <div className="mt-2 text-sm leading-6 text-slate-600">{children}</div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{actions}</div>
      </div>
    </div>
  );
}
