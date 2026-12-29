import {normalizeSearchTerm} from "@shared/utils/searchTerm";
import {useEffect, useState} from "react";

const TYPING_PAUSE_MS = 350;

/* What was typed, ready to search once the customer pauses. */
export function useSearchTerm(text: string): string {
  const term = normalizeSearchTerm(text);
  const [settled, setSettled] = useState(term);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(term), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [term]);
  const ready = term.length < 2 ? "" : settled;
  return ready.length < 2 ? "" : ready;
}
