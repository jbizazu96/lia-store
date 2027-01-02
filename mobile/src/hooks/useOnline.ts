import {useEffect, useRef, useSyncExternalStore} from "react";
import {isOnline, listenToOnline} from "@/services/network";

export const useOnline = (): boolean => useSyncExternalStore(listenToOnline, isOnline);

/* Runs when the internet is back, to load again what failed without it. */
export function useBackOnline(run: () => void): void {
  const latest = useRef(run);
  useEffect(() => { latest.current = run; });
  useEffect(() => listenToOnline(() => { if (isOnline()) latest.current(); }), []);
}
