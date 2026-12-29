import {useIsFocused} from "expo-router/react-navigation";
import {StatusBar} from "expo-status-bar";

/*
 * White clock and battery, for pages with orange behind them. Dark again
 * when the page is left. Don't use the stack's `statusBarStyle` as well:
 * on Android it wins when a page closes.
 */
export function LightStatusBar() {
  return useIsFocused() ? <StatusBar style="light"/> : null;
}
