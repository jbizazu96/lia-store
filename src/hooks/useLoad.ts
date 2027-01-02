import {useCallback, useEffect, useRef, useState} from "react";

/**
 * Loads something when a page opens or `key` changes, as in the app. `data` is undefined until it is
 * there, and an answer that comes after the key changed is dropped. An empty key loads nothing.
 */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<{key: string; data?: T; failed?: boolean}>({key});
  const latest = useRef(load);
  const request = useRef(0);
  useEffect(() => {
    latest.current = load;
  });

  const reload = useCallback(async () => {
    if (!key) return;
    const id = ++request.current;
    try {
      const data = await latest.current();
      if (id === request.current) setState({key, data});
    } catch (error) {
      console.warn(`Unable to load ${key}:`, error);
      /* Keep showing what is there if only a refresh failed. */
      if (id === request.current) setState((now) => now.key === key && now.data !== undefined ? now : {key, failed: true});
    }
  }, [key]);

  useEffect(() => {
    void reload();
    return () => {
      request.current += 1;
    };
  }, [reload]);

  const now = state.key === key ? state : {key};
  return {data: now.data, failed: Boolean(now.failed), reload};
}
