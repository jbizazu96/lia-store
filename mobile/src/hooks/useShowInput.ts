import {useEffect, useEffectEvent, useRef, type ComponentRef} from "react";
import {Keyboard, TextInput, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView, type View} from "react-native";

/*
 * Keeps the box being typed in above the keyboard, and above anything that
 * floats over the bottom of the page. The page must shrink for the keyboard,
 * with KeyboardAvoidingView. Spread `page` on the View around the ScrollView,
 * and `scroll` on the ScrollView.
 */
export function useShowInput(floatingHeight = 0) {
  const page = useRef<ComponentRef<typeof View>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const showInput = () => {
    const input = TextInput.State.currentlyFocusedInput();
    if (!input) return;
    page.current?.measureInWindow((_x, pageTop, _width, pageHeight) => {
      input.measureInWindow((_inputX, top, _inputWidth, height) => {
        const hidden = top + height + 16 - (pageTop + pageHeight - floatingHeight);
        /* A tall box keeps its first line in view. */
        const move = Math.min(hidden, top - pageTop - 32);
        if (move > 0) scroll.current?.scrollTo({y: offset.current + move});
      });
    });
  };

  /* The page needs a moment to shrink first. */
  const showSoon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(showInput, 150);
  };
  const keyboardShown = useEffectEvent(showSoon);

  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", () => keyboardShown());
    return () => {
      clearTimeout(timer.current);
      shown.remove();
    };
  }, []);

  return {
    page: {
      ref: page,
      /* Going to another box while the keyboard is already open. */
      onFocus: () => { if (Keyboard.isVisible()) showSoon(); },
    },
    scroll: {
      ref: scroll,
      scrollEventThrottle: 16,
      onScroll: ({nativeEvent}: NativeSyntheticEvent<NativeScrollEvent>) => { offset.current = nativeEvent.contentOffset.y; },
    },
  };
}
