"use client";

import {useRef, useState} from "react";
import Link from "next/link";
import {ChevronRight, Headphones, LoaderCircle, Search, ShoppingBag, Store, UserRound, type LucideIcon} from "lucide-react";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {withoutAdminPrefix} from "@/config/adminSite";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminSearchResult} from "@/types/adminWorkspace";
import {sentenceLabel} from "@/utils/adminOrders";

const TYPES: Record<string, {label: string; icon: LucideIcon}> = {
  order: {label: "Order", icon: ShoppingBag},
  customer: {label: "Customer", icon: UserRound},
  store: {label: "Store", icon: Store},
  support: {label: "Support request", icon: Headphones},
};

/** Finds an order, customer, store or support request from one box. */
export function WorkspaceSearch() {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{query: string; results: AdminSearchResult[]} | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const search = async () => {
    const text = query.trim();
    if (text.length < 2) {
      setError("Type at least 2 characters.");
      return;
    }
    const run = ++latest.current;
    setSearching(true);
    setError("");
    try {
      const {results} = await adminWorkspaceClientService.searchWorkspace(text);
      if (run === latest.current) setFound({query: text, results});
    } catch (reason) {
      console.error("Admin search failed:", reason);
      if (run === latest.current) setError("The search didn’t work. Please try again.");
    } finally {
      if (run === latest.current) setSearching(false);
    }
  };

  return (
    <section aria-labelledby="search-heading" className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
      <h2 id="search-heading" className="text-base font-semibold text-slate-900">Find anything</h2>
      <p id="search-hint" className="mt-0.5 text-sm text-slate-500">Use an order number, full email or store name</p>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          void search();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="search"
          aria-label="Search orders, customers, stores and support requests"
          aria-describedby="search-hint"
          placeholder="Search"
          maxLength={120}
          value={query}
          onChange={(event) => {
            /* Drop an answer to the earlier text, even one still on its way. */
            latest.current += 1;
            setQuery(event.target.value);
            setFound(null);
            setSearching(false);
            setError("");
          }}
          className={`${inputClass} min-w-0 flex-1`}
        />
        <button data-admin-read-action type="submit" disabled={searching} aria-label="Search" className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:h-11 ${focusRing}`}>
          {searching ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Search aria-hidden="true" className="h-4 w-4" />}
          <span className="hidden sm:inline lg:hidden">Search</span>
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p>}
      <div aria-live="polite">
        {found && (found.results.length === 0 ? (
          <p className="mt-3 break-words text-sm text-slate-500">Nothing found for “{found.query}”. Emails and order numbers must be complete.</p>
        ) : (
          <ul className="-mx-2 mt-3 divide-y divide-slate-100">
            {found.results.map((result) => {
              const type = TYPES[result.type];
              const Icon = type?.icon ?? Search;
              const detail = result.type === "support" ? sentenceLabel(result.subtitle) : result.subtitle;
              return (
                <li key={`${result.type}-${result.id}`}>
                  <Link href={withoutAdminPrefix(result.href)} className={`flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-slate-50 ${focusRing}`}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">{result.title || result.id}</span>
                      <span className="block truncate text-xs text-slate-500">{type?.label ?? sentenceLabel(result.type)}{detail && detail !== type?.label && ` · ${detail}`}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300" />
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </section>
  );
}
