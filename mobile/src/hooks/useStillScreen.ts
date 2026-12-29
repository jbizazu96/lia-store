import {useEffect, useState} from "react";
import {AccessibilityInfo} from "react-native";

/* True for people who asked their phone for less motion or use a screen reader. */
export function useStillScreen(): boolean {
  const [reduced, setReduced] = useState(false);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    void AccessibilityInfo.isScreenReaderEnabled().then(setReading);
    const subscriptions = [
      AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced),
      AccessibilityInfo.addEventListener("screenReaderChanged", setReading),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);
  return reduced || reading;
}
