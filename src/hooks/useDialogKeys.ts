import {useEffect, useRef, type RefObject} from "react";

/* The open pop-ups, the newest last. Escape closes only that one. */
const open: RefObject<HTMLElement | null>[] = [];

/** Puts the keyboard in a pop-up while it is open, closes it on Escape, then goes back. */
export function useDialogKeys(panelRef: RefObject<HTMLElement | null>, onClose: () => void): void {
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement;
    const panel = panelRef.current;
    if (!panel?.contains(previous)) panel?.focus();
    open.push(panelRef);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open.at(-1) === panelRef) close.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      open.splice(open.indexOf(panelRef), 1);
      /* Unless it closed because something else is used now, such as the search. */
      const active = document.activeElement;
      const elsewhere = active && active !== document.body && !panel?.contains(active);
      if (!elsewhere && previous instanceof HTMLElement) previous.focus();
    };
  }, [panelRef]);
}
