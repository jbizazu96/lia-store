import Image from "next/image";
import {CalendarClock} from "lucide-react";
import {BannerStatusBadge} from "@/components/admin/promotions/BannerParts";
import {focusRing, FormField, inputClass, SwitchField} from "@/components/store/StoreFormFields";
import {DateInput} from "@/components/ui/DateInput";
import type {AdminTopCardStore} from "@/types/adminWorkspace";
import {datesText, type BannerStatus} from "@/utils/homeBanners";

/** Dates as the fields hold them. */
export interface DatesDraft {
  starts: string;
  ends: string;
}

interface TopCardStoreRowProps {
  store: AdminTopCardStore;
  on: boolean;
  status: BannerStatus;
  /** Set while the admin changes the dates. */
  draft: DatesDraft | undefined;
  problem: string | null;
  writable: boolean;
  onSwitch: (on: boolean) => void;
  onEditDates: () => void;
  onDates: (dates: DatesDraft) => void;
}

/** One store on the top card: on or off, and when it shows. */
export function TopCardStoreRow({store, on, status, draft, problem, writable, onSwitch, onEditDates, onDates}: TopCardStoreRowProps) {
  const hasDates = Boolean(store.startsAt || store.endsAt);
  return (
    <li className="px-4 py-4 sm:px-5">
      <div className="flex items-center gap-3 sm:gap-4">
        <span aria-hidden="true" className="relative flex h-11 w-11 shrink-0 items-center justify-center self-start overflow-hidden rounded-full bg-orange-50 font-semibold text-orange-700">
          {store.logoUrl ? <Image src={store.logoUrl} alt="" fill sizes="44px" className="object-cover" /> : store.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <SwitchField label={store.name} description={store.city} checked={on} onChange={onSwitch} />
        </div>
      </div>
      {(on || status === "ended") && !draft && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-14 text-sm sm:pl-[60px]">
          {(status === "scheduled" || status === "ended") && <BannerStatusBadge status={status} />}
          {hasDates && <span className="text-slate-600">{datesText(store, status)}</span>}
          {on && writable && (
            <button type="button" onClick={onEditDates} aria-label={`${hasDates ? "Change dates" : "Add dates"} for ${store.name}`} className={`inline-flex min-h-9 items-center gap-1.5 rounded font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>
              <CalendarClock aria-hidden="true" className="h-4 w-4" /> {hasDates ? "Change dates" : "Add dates"}
            </button>
          )}
        </div>
      )}
      {on && draft && (
        <div className="mt-4 sm:pl-[60px]">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id={`starts-${store.id}`} label="Starts" optional>
              {(control) => <DateInput {...control} type="datetime-local" value={draft.starts} onChange={(event) => onDates({...draft, starts: event.target.value})} className={inputClass} />}
            </FormField>
            <FormField id={`ends-${store.id}`} label="Ends" optional error={problem ?? undefined}>
              {(control) => <DateInput {...control} type="datetime-local" value={draft.ends} onChange={(event) => onDates({...draft, ends: event.target.value})} className={inputClass} />}
            </FormField>
          </div>
          {(draft.starts || draft.ends) && <button type="button" onClick={() => onDates({starts: "", ends: ""})} className={`mt-2 min-h-9 rounded text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>Remove dates</button>}
        </div>
      )}
    </li>
  );
}
