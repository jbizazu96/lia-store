import Image from "next/image";
import Link from "next/link";
import {ChevronRight, Store, Truck, UtensilsCrossed} from "lucide-react";
import {RequestFace, StatusPill, WaitingSince} from "@/components/admin/requests/RequestParts";
import {APPLICATION_STATUSES} from "@/config/applicationStatus";
import {resolveStoreKind, STORE_KIND_CONFIG} from "@/config/storeKinds";
import type {AdminApplicationListItem, AdminApplicationStatus, AdminApplicationStep} from "@/types/adminWorkspace";
import {sentenceLabel} from "@/utils/adminOrders";
import {expiryWarning, isLiasTurn, nextStepWords, type ApplicationType} from "@/utils/applications";

const linkClass = "group outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500";

/** The store's logo, or a picture of what it sells. */
export function StoreLogo({url, restaurant, className = "h-11 w-11"}: {url: string | null | undefined; restaurant: boolean; className?: string}) {
  const Icon = restaurant ? UtensilsCrossed : Store;
  return (
    <span aria-hidden="true" className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-orange-100 text-orange-700 ${className}`}>
      {url ? <Image src={url} alt="" fill sizes="64px" className="object-cover" /> : <Icon className="h-5 w-5" />}
    </span>
  );
}

const placeOf = ({city, state}: AdminApplicationListItem) => [city, state].filter(Boolean).join(", ");

interface RowProps {
  type: ApplicationType;
  application: AdminApplicationListItem;
  href: string;
  /** For a list with every status in it. */
  showStatus?: boolean;
}

export function ApplicationPill({status}: {status: AdminApplicationStatus}) {
  const pill = APPLICATION_STATUSES.find(({value}) => value === status);
  return <StatusPill label={pill?.label ?? "Not sent yet"} color={pill?.color ?? "bg-slate-100 text-slate-700"} />;
}

/** Under the name on a store's or driver's own page. */
export function ApplicationLine({application: {status, step, submittedAt}, kind}: {application: {status: AdminApplicationStatus; step: AdminApplicationStep; submittedAt: string | null}; kind: string}) {
  const waits = status === "pending_review" && isLiasTurn(step);
  return <>{kind && <span>{kind}</span>}{submittedAt && <span className="inline-flex gap-1">{!waits && "Applied "}<WaitingSince date={submittedAt} waiting={waits} /></span>}</>;
}

/** A store or driver in a list, with what has to happen next. */
export function ApplicationRow({type, application, href, showStatus = false}: RowProps) {
  const {name, status, step, submittedAt} = application;
  const waiting = status === "pending_review";
  const kind = type === "store" ? resolveStoreKind(application.storeKind) : null;
  const pill = showStatus && APPLICATION_STATUSES.find(({value}) => value === status);
  const warning = status === "approved" ? expiryWarning(application.firstToExpire) : null;
  const details = kind
    ? [STORE_KIND_CONFIG[kind].shortLabel, application.ownerName, placeOf(application)]
    : [application.vehicle && sentenceLabel(application.vehicle), placeOf(application)];

  return (
    <Link href={href} className={`flex items-start gap-3 px-4 py-4 hover:bg-slate-50 sm:gap-4 sm:px-5 ${linkClass}`}>
      {kind ? <StoreLogo url={application.logoUrl} restaurant={kind === "restaurant"} /> : <RequestFace name={name} />}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="min-w-0 break-words font-semibold text-slate-900">{name}</span>
          {pill && <StatusPill {...pill} />}
          {warning && <StatusPill label={warning.text} color={warning.expired ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"} />}
        </span>
        <span className="mt-0.5 block break-words text-sm text-slate-600">{details.filter(Boolean).join(" · ")}</span>
        {(waiting || submittedAt) && (
          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            {waiting && <span className={`font-semibold ${isLiasTurn(step) ? "text-orange-800" : "text-slate-700"}`}>{nextStepWords(application)}</span>}
            {submittedAt && (isLiasTurn(step) && waiting
              ? <WaitingSince date={submittedAt} waiting />
              : <span className="inline-flex gap-1">Applied <WaitingSince date={submittedAt} waiting={false} /></span>)}
          </span>
        )}
      </span>
      <ChevronRight aria-hidden="true" className="mt-3.5 h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </Link>
  );
}

/** A store on LIA, as customers see it: its banner, logo and whether they can order. */
export function StoreCard({store, href}: {store: AdminApplicationListItem; href: string}) {
  const kind = resolveStoreKind(store.storeKind);
  return (
    <Link href={href} className={`flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white hover:border-orange-300 ${linkClass}`}>
      <span className="relative block h-28 w-full bg-orange-100">
        {store.bannerUrl
          ? <Image src={store.bannerUrl} alt="" fill sizes="(min-width: 640px) 360px, 100vw" className="object-cover" />
          : <span aria-hidden="true" className="flex h-full items-center justify-center text-orange-300">{kind === "restaurant" ? <UtensilsCrossed className="h-9 w-9" /> : <Store className="h-9 w-9" />}</span>}
      </span>
      <span className="flex min-w-0 flex-1 flex-col px-4 pb-4">
        <StoreLogo url={store.logoUrl} restaurant={kind === "restaurant"} className="-mt-7 h-14 w-14 ring-4 ring-white" />
        <span className="mt-2.5 break-words font-semibold text-slate-900 group-hover:text-orange-700">{store.name}</span>
        <span className="mt-0.5 break-words text-sm text-slate-600">{[STORE_KIND_CONFIG[kind].shortLabel, placeOf(store)].filter(Boolean).join(" · ")}</span>
        <span className="mt-auto flex items-start gap-2 pt-3 text-sm">
          <span aria-hidden="true" className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${store.isActive ? "bg-green-600" : "bg-slate-400"}`} />
          <span className={store.isActive ? "font-medium text-green-800" : "font-medium text-slate-700"}>{store.isActive ? "Customers can order" : store.step === "show" ? "Hidden. Ready to show" : `Hidden. ${nextStepWords(store)}`}</span>
        </span>
      </span>
    </Link>
  );
}

export const applicationIcon = {store: Store, driver: Truck};
