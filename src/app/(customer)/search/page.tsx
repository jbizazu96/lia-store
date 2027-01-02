"use client";

import {useEffect} from "react";
import {useRouter, useSearchParams} from "next/navigation";
import {SEARCH_OPEN} from "@/components/customer/search/SearchBox";
import {SearchResults} from "@/components/customer/search/SearchResults";
import {normalizeSearchTerm} from "../../../../shared/utils/searchTerm";

/** What was found. Without words there is nothing to show here: the search itself opens over Home. */
export default function SearchPage() {
  const router = useRouter();
  const words = (useSearchParams().get("q") ?? "").trim();
  const term = normalizeSearchTerm(words);
  useEffect(() => {
    if (!words) router.replace(SEARCH_OPEN);
  }, [router, words]);

  return (
    <div className="mx-auto max-w-[1320px] space-y-8 px-4 pt-5 md:px-8 md:pt-6">
      {words && <SearchResults key={term} term={term} words={words} />}
    </div>
  );
}
