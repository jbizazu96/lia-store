import {useCallback, useEffect, useState} from "react";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {forgetStoreData} from "@/services/store/storeData";

export interface ApplicationReview<T> {
  application: T | null;
  failed: boolean;
  /** The action being saved, or "". */
  busy: string;
  error: string;
  setError: (message: string) => void;
  reload: () => Promise<void>;
  /** Saves something, shows a short message, then loads the application again. */
  run: (name: string, action: () => Promise<unknown>, done: string) => Promise<void>;
}

/**
 * Loads one application and keeps it fresh after each decision. `fetchApplication` must be stable.
 * `lastApplication` gives it as it was last time, to show while it loads again.
 */
export function useApplicationReview<T>(fetchApplication: () => Promise<T>, lastApplication?: () => T | null): ApplicationReview<T> {
  const {showSuccess} = useSuccessToast();
  const [application, setApplication] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setApplication(await fetchApplication());
      setFailed(false);
    } catch (reason) {
      console.error("Failed to load an application:", reason);
      setFailed(true);
    }
  }, [fetchApplication]);

  /* After a change, or when someone asks for the newest: no answer that is seconds old. */
  const reload = useCallback(() => {
    forgetStoreData();
    return load();
  }, [load]);

  useEffect(() => {
    queueMicrotask(() => {
      const last = lastApplication?.();
      if (last) setApplication(last);
      void load();
    });
  }, [lastApplication, load]);

  const run = async (name: string, action: () => Promise<unknown>, done: string) => {
    setBusy(name);
    setError("");
    try {
      await action();
      showSuccess(done);
      await reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This could not be saved. Please try again.");
    } finally {
      setBusy("");
    }
  };

  return {application, failed, busy, error, setError, reload, run};
}
