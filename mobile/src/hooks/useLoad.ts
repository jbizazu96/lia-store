import {useCallback, useEffect, useRef, useState} from "react";
import {useBackOnline} from "@/hooks/useOnline";

/*
 * Loads something when a screen opens or `key` changes, and drops answers
 * that arrive after the customer has moved on.
 */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<{key: string; data?: T; failed?: boolean}>({key});
  const latest = useRef(load);
  const request = useRef(0);
  useEffect(() => { latest.current = load; });

  const reload = useCallback(async () => {
    const id = ++request.current;
    try {
      const data = await latest.current();
      if (id === request.current) setState({key, data});
    } catch (error) {
      console.warn(`Unable to load ${key}`, error);
      /* Keep showing what we have if only a refresh failed. */
      if (id === request.current) {
        setState((current) => current.key === key && current.data !== undefined
          ? current
          : {key, failed: true});
      }
    }
  }, [key]);

  useEffect(() => {
    void reload();
    return () => { request.current += 1; };
  }, [reload]);

  const current = state.key === key ? state : {key};
  useBackOnline(() => { if (current.failed) void reload(); });
  return {data: current.data, failed: Boolean(current.failed), reload};
}
