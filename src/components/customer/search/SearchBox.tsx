"use client";

import {useEffect, useRef, useState, type FormEvent, type KeyboardEvent} from "react";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {ArrowLeft, Search, X} from "lucide-react";
import {hideSides} from "@/components/customer/ui/SidePanel";
import {useAuth} from "@/context/AuthContext";
import {keepSearch} from "@/services/search/recentSearches";
import {SearchPanel, searchAddress} from "./SearchPanel";

/* Opens Home with the search ready, for links to a search without words. */
export const SEARCH_OPEN = "/home?search=open";

/** The search at the top. It opens a panel over the page; Enter leads to the results. */
export function SearchBox({className}: {className: string}) {
  const router = useRouter();
  const {user} = useAuth();
  const pathname = usePathname();
  const params = useSearchParams();
  const form = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);

  /* Shows what the results are for, also after Back. */
  const onResults = pathname === "/search";
  const searched = onResults ? params.get("q") ?? "" : "";
  const [words, setWords] = useState(searched);
  const [seen, setSeen] = useState(searched);
  if (searched !== seen) {
    setSeen(searched);
    setWords(searched);
  }

  const wanted = pathname === "/home" && params.get("search") === "open";
  useEffect(() => {
    /* The top has one for a phone and one for a computer; only one of them shows. */
    if (!wanted || !field.current?.offsetParent) return;
    field.current.focus();
    window.history.replaceState(null, "", "/home");
  }, [wanted]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (event.target instanceof Node && !form.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    /* Puts a phone's keyboard away. */
    field.current?.blur();
  };
  /* After a search the arrow leads Home; before one it only closes the panel. */
  const back = () => {
    close();
    if (onResults) router.push("/home");
  };
  const search = (event: FormEvent) => {
    event.preventDefault();
    const typed = words.trim();
    if (!typed) return;
    keepSearch(user?.uid, typed);
    close();
    router.push(searchAddress(typed));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!open) return;
    if (event.key === "Escape") return close();
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const stops = [field.current, ...(form.current?.querySelectorAll<HTMLElement>("[data-option]") ?? [])];
    const at = stops.findIndex((stop) => stop === document.activeElement);
    stops[Math.min(stops.length - 1, Math.max(0, at + (event.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };

  const round = "absolute top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600";
  return (
    <form ref={form} role="search" onSubmit={search} onKeyDown={onKeyDown} data-search-open={open ? "" : undefined} className={className}>
      {/* On a computer a card around the field, on a phone the rest of the screen. */}
      {open && (
        <div className="absolute inset-x-0 top-full h-[calc(100dvh-100%)] overflow-y-auto overscroll-contain bg-white px-2 pb-8 pt-3 md:-inset-x-3 md:-top-2 md:h-auto md:max-h-[calc(100dvh-24px)] md:rounded-[28px] md:border md:border-slate-300 md:px-3 md:pb-4 md:pt-[76px] md:shadow-xl">
          <SearchPanel uid={user?.uid} words={words.trim()} onDone={close} />
        </div>
      )}
      <div className="relative">
        {open || onResults
          ? <button type="button" onClick={back} aria-label={onResults ? "Back to Home" : "Close the search"} className={`${round} left-1.5 text-slate-900 hover:bg-stone-200`}><ArrowLeft className="h-5 w-5" /></button>
          : <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-600" aria-hidden="true" />}
        <input
          ref={field}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={words}
          onChange={(event) => { setWords(event.target.value); setOpen(true); }}
          onFocus={() => { hideSides(); setOpen(true); }}
          onClick={() => setOpen(true)}
          aria-label="Search LIA"
          placeholder="Search stores, food and products"
          className="h-11 w-full rounded-full bg-stone-100 pl-12 pr-12 text-base text-slate-900 outline-none transition placeholder:text-slate-600 hover:bg-stone-200/70 focus:bg-stone-50 focus:ring-2 focus:ring-slate-900 md:text-[15px] [&::-webkit-search-cancel-button]:hidden"
        />
        {words && <button type="button" onClick={() => { setWords(""); field.current?.focus(); }} aria-label="Clear the search" className={`${round} right-1.5 hover:bg-stone-200`}><span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white"><X className="h-3 w-3" strokeWidth={3} /></span></button>}
      </div>
    </form>
  );
}
