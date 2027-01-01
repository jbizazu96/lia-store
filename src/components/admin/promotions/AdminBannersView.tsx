"use client";

import {useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {ArrowLeft, ArrowRight, Megaphone} from "lucide-react";
import {BackLink} from "@/components/admin/BackLink";
import {EmptyList} from "@/components/admin/catalog/CatalogParts";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {BANNER_STATUS, BannerPreview, BannerStatusBadge} from "@/components/admin/promotions/BannerParts";
import {PromotionLayoutCard} from "@/components/admin/promotions/PromotionLayoutCard";
import {LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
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
const moveButton = `inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-30 ${focusRing}`;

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

  const live = banners.filter((banner) => statusOf(banner) === "live").length;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <BackLink href="/promotions" label="Home promotions" />
      <OrangeTop
        label="Promotion cards"
        title={!loaded ? "Cards on Home" : live === 0 ? "No card shows now" : live === 1 ? "1 card shows now" : `${live} cards show now`}
        text="They take turns below “Stores near you”, in the order you see here."
        action={writable ? {href: "/promotions/new", label: "Add a promotion"} : null}
      />

      {failed && <LoadFailed text="The promotions didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}

      {banners.length > 0 && (
        <FilterTabs
          label="Filter promotions by status"
          tabs={[{value: "all", label: "All", count: banners.length}, ...STATUSES.map((status) => ({...BANNER_STATUS[status], value: status, count: banners.filter((banner) => statusOf(banner) === status).length}))]}
          value={filter}
          onChange={setFilter}
        />
      )}

      <div ref={topRef} className="scroll-mt-20 space-y-5">
        {!loaded ? !failed && (
          <div role="status" aria-label="Loading promotions" className="grid animate-pulse gap-5 motion-reduce:animate-none sm:grid-cols-2">
            {Array.from({length: 2}, (_, index) => <div key={index} className="h-72 rounded-3xl bg-slate-200/60" />)}
          </div>
        ) : current.items.length > 0 ? (
          <ol className="grid gap-5 sm:grid-cols-2">
            {current.items.map((banner, index) => {
              const place = (current.page - 1) * PAGE_SIZE + index;
              const status = statusOf(banner);
              return (
                <li key={banner.id} className={`flex min-w-0 flex-col p-3 ${requestCardClass}`}>
                  <Link href={`/promotions/${banner.id}`} className={`group flex flex-1 flex-col rounded-3xl ${focusRing}`}>
                    <span className={`block transition-opacity group-hover:opacity-90 ${status === "off" || status === "ended" ? "opacity-50" : ""}`}><BannerPreview wide banner={banner} /></span>
                    <span className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2">
                      <BannerStatusBadge status={status} />
                      <span className="text-sm font-semibold text-orange-700 group-hover:text-orange-800">{writable ? "Change" : "See it"}</span>
                    </span>
                    <span className="mt-1.5 block px-2 pb-1 text-sm text-slate-600">{datesText(banner, status)}{banner.freeDeliveryFromCents !== null && `. Free delivery from ${formatCents(banner.freeDeliveryFromCents)}`}{banner.firstOrderOnly && ". Only for a first order"}</span>
                  </Link>
                  {movable && (
                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <button type="button" disabled={busy !== "" || place === 0} onClick={() => void move(banner.id, -1)} aria-label={`Move ${banner.title} earlier`} className={moveButton}><ArrowLeft aria-hidden="true" className="h-4 w-4" /> Earlier</button>
                      <span className="text-sm tabular-nums text-slate-600">{place + 1} of {banners.length}</span>
                      <button type="button" disabled={busy !== "" || place === banners.length - 1} onClick={() => void move(banner.id, 1)} aria-label={`Move ${banner.title} later`} className={moveButton}>Later <ArrowRight aria-hidden="true" className="h-4 w-4" /></button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <EmptyList icon={Megaphone} title={banners.length === 0 ? "No promotions yet" : filter === "live" ? "Customers see no promotions now" : "Nothing here"} note={banners.length === 0 ? "Add one to share news or an offer on Home." : "Choose All to see every promotion."} />
        )}
        {shown.length > PAGE_SIZE && (
          <StorePagination label="Promotion pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={shown.length} hasNext={current.hasNext} disabled={busy !== ""} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />
        )}
      </div>

      {loaded && <PromotionLayoutCard key={`${loaded.layout.cardSeconds}-${loaded.layout.cardsPerRow}`} saved={loaded.layout} live={live} writable={writable} onSaved={reload} />}
    </div>
  );
}
