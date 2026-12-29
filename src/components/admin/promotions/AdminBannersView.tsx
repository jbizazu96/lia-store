"use client";

import {useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {ArrowDown, ArrowUp, ChevronRight, Megaphone, Percent, Plus, Store} from "lucide-react";
import {BANNER_STATUS, bannerBackground, BannerPicture, BannerStatusBadge} from "@/components/admin/promotions/BannerParts";
import {PromotionLayoutCard} from "@/components/admin/promotions/PromotionLayoutCard";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {getHomeBanners, saveHomeBanner} from "@/services/admin/adminBannerService";
import type {HomePromotion} from "@/types/homePromotion";
import {formatCents} from "@/utils/adminPrices";
import {bannerStatus, datesText, movedBanners, type BannerStatus} from "@/utils/homeBanners";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;
const STATUSES = Object.keys(BANNER_STATUS) as BannerStatus[];
const moveButton = `flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-30 ${focusRing}`;

export function AdminBannersView() {
  const router = useRouter();
  const pathname = usePathname();
  const requested = useSearchParams().get("status");
  const filter = STATUSES.find((status) => status === requested) ?? "all";
  const writable = useAdminAccess().canWrite("promotions");
  const {application: loaded, failed, busy, error, reload, run} = useApplicationReview(getHomeBanners);
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const banners = loaded?.banners ?? [];
  const statusOf = (banner: HomePromotion) => bannerStatus(banner, loaded?.loadedAt ?? 0);
  const shown = filter === "all" ? banners : banners.filter((banner) => statusOf(banner) === filter);
  const current = listPage(shown, requestedPage, PAGE_SIZE);
  /* Moving a banner only makes sense next to all the others. */
  const movable = writable && filter === "all" && banners.length > 1;

  const setFilter = (next: string) => {
    setRequestedPage(1);
    router.replace(next === "all" ? pathname : `${pathname}?status=${next}`, {scroll: false});
  };

  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  const move = (id: string, step: -1 | 1) => run("move", () => Promise.all(movedBanners(banners, id, step).map(saveHomeBanner)), "Order saved.");

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Home promotions</h1>
          <p className="mt-1 text-sm text-slate-500">What customers see on the app’s Home page</p>
        </div>
        {writable && <Link href={`${pathname}/new`} className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`}><Plus aria-hidden="true" className="h-4 w-4" /> Add promotion</Link>}
      </header>

      <Link href={`${pathname}/top-card`} className={`group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 transition-colors hover:bg-slate-50 sm:gap-4 sm:p-5 ${focusRing}`}>
        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Store className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900">Stores on the top card</span>
          <span className="mt-0.5 block text-sm text-slate-600">Choose the stores, their dates and the speed of the big orange card</span>
        </span>
        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
      </Link>

      <Link href={`${pathname}/stores`} className={`group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 transition-colors hover:bg-slate-50 sm:gap-4 sm:p-5 ${focusRing}`}>
        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Percent className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900">Store sales</span>
          <span className="mt-0.5 block text-sm text-slate-600">See what stores put on sale, and turn one off</span>
        </span>
        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
      </Link>

      <div>
        <h2 className="text-lg font-semibold text-slate-900">Promotions</h2>
        <p className="mt-0.5 text-sm text-slate-500">Colorful cards on Home, in this order. They start below “Stores near you”.</p>
      </div>

      {loaded && (
        <PromotionLayoutCard
          key={`${loaded.layout.cardSeconds}-${loaded.layout.cardsPerRow}`}
          saved={loaded.layout}
          live={banners.filter((banner) => statusOf(banner) === "live").length}
          writable={writable}
          onSaved={reload}
        />
      )}

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">The promotions didn’t load. Check your connection and try again.</p>
          <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}

      {banners.length > 0 && (
        <FilterTabs
          label="Filter promotions by status"
          tabs={[{value: "all", label: "All", count: banners.length}, ...STATUSES.map((status) => ({...BANNER_STATUS[status], value: status, count: banners.filter((banner) => statusOf(banner) === status).length}))]}
          value={filter}
          onChange={setFilter}
        />
      )}

      <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-8">
        {!loaded ? !failed && (
          <div role="status" aria-label="Loading promotions" className="animate-pulse divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
            {Array.from({length: 3}, (_, index) => <div key={index} className="flex items-center gap-4 px-5 py-6"><span className="h-11 w-11 rounded-xl bg-slate-100" /><span className="h-4 w-1/2 rounded bg-slate-100" /></div>)}
          </div>
        ) : current.items.length > 0 ? (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            {current.items.map((banner, index) => {
              const place = (current.page - 1) * PAGE_SIZE + index;
              const status = statusOf(banner);
              return (
                <li key={banner.id} className="flex items-center">
                  <Link href={`${pathname}/${banner.id}`} className="group flex min-w-0 flex-1 items-center gap-3 py-4 pl-4 pr-3 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:pl-5">
                    <span aria-hidden="true" style={bannerBackground(banner.theme)} className="flex h-11 w-11 shrink-0 items-center justify-center self-start rounded-xl"><BannerPicture picture={banner.picture} className="h-8 w-8" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="min-w-0 break-words text-sm font-semibold text-slate-900">{banner.title}</span>
                        <BannerStatusBadge status={status} />
                      </span>
                      <span className="mt-0.5 block break-words text-sm text-slate-600">{banner.subtitle}</span>
                      <span className="mt-1 block text-xs text-slate-500">{datesText(banner, status)}{banner.freeDeliveryFromCents !== null && ` · Free delivery from ${formatCents(banner.freeDeliveryFromCents)}`}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
                  </Link>
                  {movable && (
                    <span className="flex shrink-0 flex-col pr-2">
                      <button type="button" disabled={busy !== "" || place === 0} onClick={() => void move(banner.id, -1)} aria-label={`Move ${banner.title} up`} className={moveButton}><ArrowUp aria-hidden="true" className="h-4 w-4" /></button>
                      <button type="button" disabled={busy !== "" || place === banners.length - 1} onClick={() => void move(banner.id, 1)} aria-label={`Move ${banner.title} down`} className={moveButton}><ArrowDown aria-hidden="true" className="h-4 w-4" /></button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Megaphone aria-hidden="true" className="h-7 w-7" /></span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{banners.length === 0 ? "No promotions yet" : filter === "live" ? "Customers see no promotions now" : "Nothing here"}</h2>
            <p className="mt-1 text-sm text-slate-500">{banners.length === 0 ? "Add one to share news or an offer on Home." : "Choose All to see every promotion."}</p>
          </div>
        )}
        {shown.length > PAGE_SIZE && (
          <StorePagination label="Promotion pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={shown.length} hasNext={current.hasNext} disabled={busy !== ""} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />
        )}
      </div>
    </div>
  );
}
