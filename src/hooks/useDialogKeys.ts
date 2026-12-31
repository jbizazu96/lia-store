import {useEffect, useRef, type RefObject} from "react";

/** Puts the keyboard in a pop-up while it is open, closes it on Escape, then goes back. */
export function useDialogKeys(panelRef: RefObject<HTMLElement | null>, onClose: () => void): void {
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
  }, [panelRef]);
}
