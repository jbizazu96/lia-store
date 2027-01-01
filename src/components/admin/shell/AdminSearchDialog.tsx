"use client";

import {useRef, useState, type KeyboardEvent} from "react";
import Link from "next/link";
import {Headphones, LoaderCircle, Search, ShoppingBag, Store, UserRound, X, type LucideIcon} from "lucide-react";
import {ADMIN_NOTIFICATIONS, isAdminGroup, type AdminMenuEntry} from "@/config/adminNavigation";
import {ADMIN_SETTINGS_PAGES} from "@/config/adminSettingsPages";
import {withoutSitePrefix} from "@/config/sites";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useDialogKeys} from "@/hooks/useDialogKeys";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminSearchResult} from "@/types/adminWorkspace";
import {sentenceLabel} from "@/utils/adminOrders";
import {findAdminPages, type SearchablePage} from "@/utils/adminSearch";

const TYPES: Record<string, {label: string; icon: LucideIcon}> = {
  order: {label: "Order", icon: ShoppingBag},
  customer: {label: "Customer", icon: UserRound},
  store: {label: "Store", icon: Store},
  support: {label: "Support request", icon: Headphones},
};
const rowClass = (chosen: boolean) => `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left outline-none ${chosen ? "bg-orange-50" : ""}`;

/**
 * Goes to a page by its name, and finds an order, customer, store or support
 * request. Pages show while typing; LIA is only searched when someone asks.
 */
export function AdminSearchDialog({menu, onClose}: {menu: AdminMenuEntry[]; onClose: () => void}) {
  const {can, isMaster} = useAdminAccess();
  const canFind = can("operations");
  const panelRef = useRef<HTMLDivElement>(null);
  const latest = useRef(0);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState(0);
  const [found, setFound] = useState<AdminSearchResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  useDialogKeys(panelRef, onClose);

  const pages: SearchablePage[] = [
    ...menu.flatMap((entry) => isAdminGroup(entry) ? entry.pages.map((page) => ({...page, note: entry.name})) : [{...entry, note: ""}]),
    {...ADMIN_NOTIFICATIONS, note: ""},
    ...(can("settings") ? ADMIN_SETTINGS_PAGES.flatMap(({links}) => links).filter(({masterOnly}) => !masterOnly || isMaster).map(({name, note, path, icon}) => ({name, note, icon, href: `/settings/${path}`})) : []),
  ];
  const text = query.trim();
  const matches = findAdminPages(pages, text);
  const offersFind = canFind && text.length >= 2 && !found;
  const total = (found?.length ?? 0) + matches.length + (offersFind ? 1 : 0);
  const firstPage = found?.length ?? 0;

  const find = async () => {
    const run = ++latest.current;
    setSearching(true);
    setError("");
    try {
      const {results} = await adminWorkspaceClientService.searchWorkspace(text);
      if (run !== latest.current) return;
      setFound(results);
      setChosen(0);
    } catch (reason) {
      console.error("Admin search failed:", reason);
      if (run === latest.current) setError("The search didn’t work. Please try again.");
    } finally {
      if (run === latest.current) setSearching(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (total === 0) return;
      const next = (chosen + (event.key === "ArrowDown" ? 1 : -1) + total) % total;
      setChosen(next);
      document.getElementById(`admin-find-${next}`)?.scrollIntoView({block: "nearest"});
    }
    if (event.key === "Enter") {
      event.preventDefault();
      /* A click, so that a page with unsaved changes can still ask first. */
      document.getElementById(`admin-find-${chosen}`)?.click();
    }
  };
  const option = (index: number) => ({id: `admin-find-${index}`, role: "option" as const, "aria-selected": index === chosen, tabIndex: -1, onMouseMove: () => setChosen(index)});

  return (
    <div className="fixed inset-0 z-[60] flex justify-center bg-slate-900/40 backdrop-blur-sm sm:px-4 sm:pt-[12vh] print:hidden" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search LIA Admin"
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          /* Only the box and the close button take the keyboard; arrows move through the list. */
          const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-stop]")];
          event.preventDefault();
          stops[(stops.indexOf(document.activeElement as HTMLElement) + 1) % stops.length]?.focus();
        }}
        className="flex h-dvh w-full flex-col overflow-hidden bg-white pt-[env(safe-area-inset-top)] shadow-2xl outline-none sm:h-auto sm:max-h-[70vh] sm:max-w-xl sm:self-start sm:rounded-3xl sm:pt-0"
      >
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-100 pl-5 pr-2">
          {searching ? <LoaderCircle aria-hidden="true" className="h-5 w-5 shrink-0 animate-spin text-orange-600" /> : <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-orange-600" />}
          <input
            autoFocus
            data-stop
            type="text"
            role="combobox"
            aria-expanded={total > 0}
            aria-controls="admin-find-list"
            aria-activedescendant={total > 0 ? `admin-find-${chosen}` : undefined}
            aria-label={canFind ? "Search pages, orders, customers and stores" : "Search pages"}
            placeholder={canFind ? "Page, order number, email or store" : "Page or setting"}
            autoComplete="off"
            maxLength={120}
            value={query}
            onKeyDown={onKeyDown}
            onChange={(event) => {
              /* Drop an answer to the earlier text, even one still on its way. */
              latest.current += 1;
              setQuery(event.target.value);
              setChosen(0);
              setFound(null);
              setSearching(false);
              setError("");
            }}
            className="h-full min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none"
          />
          <button data-stop type="button" onClick={onClose} aria-label="Close search" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-orange-500"><X aria-hidden="true" className="h-5 w-5" /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div aria-live="polite">
            {error && <p className="px-3 py-3 text-sm font-medium text-red-700">{error}</p>}
            {found?.length === 0 && <p className="break-words px-3 py-3 text-sm text-slate-500">Nothing found for “{text}”. Emails and order numbers must be complete.</p>}
            {total === 0 && !found && text && <p className="break-words px-3 py-3 text-sm text-slate-500">No page is called “{text}”.</p>}
          </div>
          <div id="admin-find-list" role="listbox" aria-label="Results">
            {found?.map((result, index) => {
              const type = TYPES[result.type];
              const Icon = type?.icon ?? Search;
              const detail = result.type === "support" ? sentenceLabel(result.subtitle) : result.subtitle;
              return (
                <Link key={`${result.type}-${result.id}`} {...option(index)} href={withoutSitePrefix(result.href)} onClick={onClose} className={rowClass(index === chosen)}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-900">{result.title || result.id}</span>
                    <span className="block truncate text-xs text-slate-500">{type?.label ?? sentenceLabel(result.type)}{detail && detail !== type?.label && ` · ${detail}`}</span>
                  </span>
                </Link>
              );
            })}
            {matches.map(({name, note, href, icon: Icon}, index) => (
              <Link key={href} {...option(firstPage + index)} href={href} onClick={onClose} className={rowClass(firstPage + index === chosen)}>
                <Icon aria-hidden="true" className={`h-5 w-5 shrink-0 ${firstPage + index === chosen ? "text-orange-700" : "text-slate-500"}`} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{name}</span>
                {note && <span className="max-w-[50%] truncate text-xs text-slate-500">{note}</span>}
              </Link>
            ))}
            {offersFind && (
              <button type="button" {...option(total - 1)} disabled={searching} onClick={() => void find()} className={rowClass(total - 1 === chosen)}>
                <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-orange-700" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{searching ? "Searching" : "Find"} “{text}” in orders, customers and stores</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
