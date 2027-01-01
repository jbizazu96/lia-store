"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {BackLink} from "@/components/admin/BackLink";
import {BannerForm} from "@/components/admin/promotions/BannerForm";
import {BannerStatusBadge} from "@/components/admin/promotions/BannerParts";
import {LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {getHomeBanners} from "@/services/admin/adminBannerService";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {formatCents} from "@/utils/adminPrices";
import {bannerStatus, type BannerDraft} from "@/utils/homeBanners";

const LIST_HREF = "/promotions/cards";
const SAVED_MESSAGE = {
  live: "Saved. Customers see it in the app now.",
  scheduled: "Saved. It will show on its start date, without a notification.",
  ended: "Saved. Its end date has passed, so customers won’t see it.",
  off: "Saved. It’s off, so customers won’t see it.",
};

/** Null adds a new banner. */
export function AdminBannerView({bannerId}: {bannerId: string | null}) {
  const router = useRouter();
  const writable = useAdminAccess().canWrite("promotions");
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const {application: loaded, failed, reload} = useApplicationReview(getHomeBanners);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const banner = loaded?.banners.find(({id}) => id === bannerId) ?? null;
  const ready = loaded && (banner || (bannerId === null && writable));

  /* New banners go last. */
  const blank: BannerDraft = {
    title: "", subtitle: "", ctaLabel: "Shop now", targetPath: "/home", storeIds: [], theme: "orange", picture: "gift", startsAt: null, endsAt: null, isActive: false, firstOrderOnly: false, freeDeliveryFromCents: null,
    position: Math.min(1000, Math.max(-1, ...(loaded?.banners ?? []).map(({position}) => position)) + 1),
  };

  const save = async (draft: BannerDraft) => {
    const status = bannerStatus(draft);
    /* The server announces a banner the first time it is saved as showing. */
    if (status === "live" && (!banner || bannerStatus(banner) !== "live")) {
      const agreed = await confirm({
        title: "Show this promotion now?",
        message: `${draft.freeDeliveryFromCents === null ? "" : `While it shows, delivery is free from ${formatCents(draft.freeDeliveryFromCents)}, in place of the usual amount. `}Customers will see it on Home. If it’s the first time, LIA also sends a notification with this title and message to every customer who allows promotions.`,
        confirmLabel: "Show it",
        cancelLabel: "Not yet",
      });
      if (!agreed) return false;
    }
    await adminWorkspaceClientService.saveHomePromotion(bannerId, draft);
    showSuccess(SAVED_MESSAGE[status]);
    router.push(LIST_HREF);
    return true;
  };

  const remove = async () => {
    if (!banner || !await confirm({title: "Delete this promotion?", message: "This can’t be undone. To use it again later, turn it off instead.", confirmLabel: "Delete promotion", cancelLabel: "Keep promotion", destructive: true})) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await adminWorkspaceClientService.deleteHomePromotion(banner.id);
      showSuccess("Promotion deleted.");
      router.replace(LIST_HREF);
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : "The promotion could not be deleted. Please try again.");
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <BackLink href={LIST_HREF} label="Promotion cards" />
      {ready && (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{!banner ? "Add a promotion" : writable ? "Edit promotion" : "Promotion"}</h1>
            {banner && <BannerStatusBadge status={bannerStatus(banner, loaded.loadedAt)} />}
          </div>
          <BannerForm initial={banner ?? blank} isNew={!banner} writable={writable} onSave={save}>
            {banner && writable && (
              <div className="text-center">
                <button type="button" disabled={deleting} onClick={() => void remove()} className={`min-h-11 rounded-xl px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50 ${focusRing}`}>{deleting ? "Deleting…" : "Delete this promotion"}</button>
                {deleteError && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{deleteError}</p>}
              </div>
            )}
          </BannerForm>
        </>
      )}
      {failed && !loaded && <LoadFailed text="This page didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {loaded && !ready && (
        <div className={`px-6 py-16 text-center ${requestCardClass}`}>
          <h1 className="text-lg font-semibold text-slate-900">{bannerId === null ? "You can’t add promotions" : "This promotion doesn’t exist"}</h1>
          <p className="mt-1 text-sm text-slate-600">{bannerId === null ? "Your account can only view them." : "It may have been deleted."}</p>
        </div>
      )}
      {!loaded && !failed && (
        <div role="status" aria-label="Loading promotion" className="animate-pulse space-y-5 motion-reduce:animate-none">
          <div className="h-9 w-48 rounded-lg bg-slate-200/70" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]"><div className="h-96 rounded-3xl bg-slate-200/50" /><div className="h-72 rounded-3xl bg-slate-200/50" /></div>
        </div>
      )}
    </div>
  );
}
