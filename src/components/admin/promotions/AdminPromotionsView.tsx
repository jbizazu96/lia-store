"use client";

import Link from "next/link";
import {ChevronRight} from "lucide-react";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {HomeDrawing, PartNumber} from "@/components/admin/promotions/HomeDrawing";
import {LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {getHomeNow} from "@/services/admin/adminBannerService";
import {bannerStatus} from "@/utils/homeBanners";

/** What customers see on the app's Home now, and the three parts an administrator can change. */
export function AdminPromotionsView() {
  const writable = useAdminAccess().canWrite("promotions");
  const {application: loaded, failed, reload} = useApplicationReview(getHomeNow);
  const statuses = loaded?.banners.map((banner) => bannerStatus(banner, loaded.loadedAt)) ?? [];
  const live = loaded?.banners.filter((_, index) => statuses[index] === "live") ?? [];
  const later = statuses.filter((status) => status === "scheduled").length;
  const sales = loaded ? `${loaded.sales.length}${loaded.moreSales ? "+" : ""}` : "";

  /* In the order customers meet them. */
  const parts = [
    {href: "/promotions/top-card", title: "Top card", now: "The nearest stores take turns", text: "Choose which stores may show, for how long, and how fast they change."},
    {href: "/promotions/cards", title: "Promotion cards", now: !loaded ? "" : `${live.length === 0 ? "None show" : live.length === 1 ? "1 shows" : `${live.length} show`} now${later ? `, ${later} ${later === 1 ? "starts" : "start"} later` : ""}`, text: "Add, change and order the colorful cards."},
    {href: "/promotions/stores", title: "Store sales", now: !loaded ? "" : loaded.sales.length === 0 ? "None on now" : `${sales} on now`, text: "See what stores put on sale, and turn one off."},
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <OrangeTop
        label="Home promotions"
        title={!loaded ? "The app’s Home page" : live.length === 0 ? "No promotion shows now" : live.length === 1 ? "1 promotion shows now" : `${live.length} promotions show now`}
        text="Change what customers see when they open the app."
        action={writable ? {href: "/promotions/new", label: "Add a promotion"} : null}
      />
      {failed && <LoadFailed text="What shows now didn’t load. Check your connection and try again." onRetry={() => void reload()} />}

      <div className="grid items-start gap-6 md:grid-cols-[20rem_minmax(0,1fr)] lg:gap-10">
        <div className="order-last md:order-first"><HomeDrawing banner={live[0] ?? null} sale={loaded?.sales[0] ?? null} /></div>
        <ul className="min-w-0 space-y-4">
          {parts.map(({href, title, now, text}, index) => (
            <li key={href}>
              <Link href={href} className={`group flex items-start gap-4 p-5 transition-colors hover:border-orange-300 sm:p-6 ${requestCardClass} ${focusRing}`}>
                <PartNumber number={index + 1} />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold text-slate-900">{title}</span>
                  {now && <span className="mt-0.5 block font-medium text-orange-700">{now}</span>}
                  <span className="mt-1 block text-sm text-slate-600">{text}</span>
                </span>
                <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 self-center text-slate-300 group-hover:text-orange-600" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
