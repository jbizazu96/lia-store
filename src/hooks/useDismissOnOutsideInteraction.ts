import {useEffect, useRef, type RefObject} from "react";

/**
 * Closes a popup when the user taps, scrolls or swipes outside it, or presses
 * Escape. Scrolling inside the popup itself never closes it.
 */
export function useDismissOnOutsideInteraction(
  container: RefObject<HTMLElement | null>,
  active: boolean,
  onDismiss: () => void,
): void {
  const dismiss = useRef(onDismiss);

  useEffect(() => {
    dismiss.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!active) return;

    const onOutside = (event: Event) => {
      if (event.target instanceof Node && container.current?.contains(event.target)) return;
      dismiss.current();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss.current();
    };
    /* touchmove and wheel also cover pages too short to emit a scroll event. */
    const events = ["pointerdown", "scroll", "touchmove", "wheel"] as const;
    const options = {capture: true, passive: true};

    events.forEach((name) => window.addEventListener(name, onOutside, options));
    window.addEventListener("keydown", onKeyDown);

    return () => {
      events.forEach((name) => window.removeEventListener(name, onOutside, options));
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active, container]);
}
