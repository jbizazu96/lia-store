import {useRef, useState} from "react";
import {toAccountError} from "@/services/account";

/*
 * Runs a form's action once at a time and keeps its error message.
 * `check` returns a message to show, or "" when the form can be sent.
 */
export function useSubmit() {
  const running = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(
    check: () => string,
    action: () => Promise<void>,
    onError?: (error: ReturnType<typeof toAccountError>) => void,
  ) {
    if (running.current) return;
    const problem = check();
    setError(problem);
    if (problem) return;
    running.current = true;
    setLoading(true);
    try {
      await action();
    } catch (reason) {
      const accountError = toAccountError(reason, "Something went wrong. Please try again.");
      setError(accountError.message);
      onError?.(accountError);
    } finally {
      running.current = false;
      setLoading(false);
    }
  }

  return {loading, error, submit};
}
