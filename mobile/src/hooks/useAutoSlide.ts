import {useIsFocused} from "expo-router/react-navigation";
import {useEffect, useRef, useState, type ComponentRef} from "react";
import type {ScrollView, ScrollViewProps} from "react-native";
import {useStillScreen} from "@/hooks/useStillScreen";

/* Longer than the phone needs to move to the next slide. */
const MOVE_MS = 700;

/*
 * Moves a row of slides by itself, one step at a time. It waits while the
 * customer touches the row and goes on from where their swipe ended. After
 * the last slide it goes back to the first. With `endless`, the row has a
 * copy of the first at the end instead, so it always moves forward; the jump
 * from the copy back to the first can't be seen.
 */
export function useAutoSlide(count: number, step: number, everyMs: number, endless = false) {
  const focused = useIsFocused();
  const still = useStillScreen();
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const dragging = useRef(false);
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(settling.current), []);
  /* The slide that shows; `count` is the copy of the first. */
  const [position, setPosition] = useState(0);
  /* How many times all the slides came around. */
  const [round, setRound] = useState(0);
  const [touched, setTouched] = useState(false);
  const atCopy = endless && position === count;
  /* Going back from the copy can't be seen, so it always happens. */
  const moving = count > 1 && !touched && (atCopy || (focused && !still));

  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => {
      const next = atCopy || (!endless && position >= count - 1) ? 0 : position + 1;
      list.current?.scrollTo({x: next * step, animated: !atCopy});
      setPosition(next);
      if (atCopy) setRound((current) => current + 1);
    }, atCopy ? MOVE_MS : everyMs);
    return () => clearTimeout(timer);
  }, [atCopy, everyMs, moving, position, step]);

  const release = () => { if (!dragging.current) setTouched(false); };

  function settle() {
    dragging.current = false;
    setPosition(Math.round(offset.current / step));
    setTouched(false);
  }

  const scrollProps: ScrollViewProps = {
    horizontal: true,
    showsHorizontalScrollIndicator: false,
    scrollEventThrottle: 16,
    onScroll: ({nativeEvent}) => { offset.current = nativeEvent.contentOffset.x; },
    onTouchStart: () => setTouched(true),
    onTouchEnd: release,
    /* The page started scrolling instead. */
    onTouchCancel: release,
    onScrollBeginDrag: () => {
      clearTimeout(settling.current);
      dragging.current = true;
      setTouched(true);
    },
    onScrollEndDrag: () => { settling.current = setTimeout(settle, MOVE_MS); },
  };
  return {list, position, round, atCopy, scrollProps};
}
