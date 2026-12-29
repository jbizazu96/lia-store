import {createContext, use, useCallback, useRef} from "react";
import {Platform, type NativeScrollEvent, type NativeSyntheticEvent} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";

/* Makes the floating tab bar small or full size. */
export const TabBarContext = createContext<(small: boolean) => void>(() => {});

/* The height of the bar when it is open. */
export const FULL_HEIGHT = 64;
/* Close to the top the bar is always full size. */
const TOP = 40;
/* Smaller moves are only a resting finger. */
const MOVE = 8;

/* Give this to the `onScroll` of every tab's page: down shrinks the bar, up opens it. */
export function useTabBarScroll() {
  const setSmall = use(TabBarContext);
  const last = useRef(0);
  return useCallback(({nativeEvent}: NativeSyntheticEvent<NativeScrollEvent>) => {
    const {contentOffset, contentSize, layoutMeasurement} = nativeEvent;
    /* The iPhone bounces past the end and back, which is not scrolling up. */
    const y = Math.min(contentOffset.y, contentSize.height - layoutMeasurement.height);
    const moved = y - last.current;
    if (y > TOP && Math.abs(moved) < MOVE) return;
    last.current = y;
    setSmall(y > TOP && moved > 0);
  }, [setSmall]);
}

/* How far the bar is from the bottom of the phone. The iPhone's home line may be lower than its safe area. */
export function useTabBarBottom(): number {
  const {bottom} = useSafeAreaInsets();
  return Platform.OS === "ios" ? Math.max(bottom - 12, 12) : bottom + 8;
}

/* The space to leave at the end of a tab's page, because the bar floats over it. */
export function useTabBarSpace(): number {
  return useTabBarBottom() + FULL_HEIGHT + 22;
}
