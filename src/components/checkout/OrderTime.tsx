"use client";

import {useMemo, useState} from "react";
import {AnimatePresence} from "framer-motion";
import {Dialog, mainButton} from "@/components/customer/ui/Dialog";
import type {FulfillmentType, ScheduledFulfillmentWindow} from "@/types/fulfillment";
import {orderDays, slotName, slotTime} from "../../../shared/delivery/orderTimes";
import {linkButton} from "./CheckoutBox";

interface OrderTimeProps {
  way: FulfillmentType;
  timezone: string;
  /* When the list of times was made. */
  from: number;
  slots: ScheduledFulfillmentWindow[];
  /* Null is as soon as possible. */
  chosen: ScheduledFulfillmentWindow | null;
  isOpen: boolean;
  /* "about 25–40 min", or empty. */
  soon: string;
  onChoose: (slot: ScheduledFulfillmentWindow | null) => void;
}

function Mark({on}: {on: boolean}) {
  return <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-orange-700" : "border-slate-400"}`}>{on && <span className="h-2.5 w-2.5 rounded-full bg-orange-700" />}</span>;
}

const row = "flex w-full items-center gap-3.5 rounded-xl border px-4 py-3 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 disabled:cursor-not-allowed disabled:opacity-55";
const look = (on: boolean) => on ? "border-orange-700 bg-orange-50" : "border-slate-200 enabled:hover:border-slate-400";

/** As soon as possible, or a time the customer picks. */
export function OrderTime({way, timezone, from, slots, chosen, isOpen, soon, onChoose}: OrderTimeProps) {
  const [picking, setPicking] = useState(false);
  const pickup = way === "pickup";
  const later = chosen !== null;
  return (
    <div role="group" aria-label={pickup ? "Pickup time" : "Delivery time"} className="mt-3 grid gap-2.5 sm:grid-cols-2">
      <button type="button" aria-pressed={isOpen && !later} disabled={!isOpen} onClick={() => onChoose(null)} className={`${row} ${look(isOpen && !later)}`}>
        <Mark on={isOpen && !later} />
        <span className="min-w-0"><b className="block text-[15px] font-semibold">As soon as possible</b><span className="text-sm text-slate-600">{!isOpen ? "The store is closed now" : soon && `${pickup ? "Ready in" : "Arrives in"} ${soon}`}</span></span>
      </button>
      {slots.length > 0 && (
        <button type="button" aria-pressed={later} onClick={() => setPicking(true)} className={`${row} ${look(later)}`}>
          <Mark on={later} />
          <span className="min-w-0 flex-1"><b className="block text-[15px] font-semibold">Schedule for later</b><span className="block text-sm text-slate-600">{slotName(chosen ?? slots[0], timezone).replace(/^/, chosen ? "" : "From ")}</span></span>
          {later && <span aria-hidden="true" className={`${linkButton} text-sm`}>Change</span>}
        </button>
      )}
      <AnimatePresence>
        {picking && <TimePicker way={way} timezone={timezone} from={from} slots={slots} chosen={chosen} onClose={() => setPicking(false)} onChoose={(slot) => { onChoose(slot); setPicking(false); }} />}
      </AnimatePresence>
    </div>
  );
}

function TimePicker({way, timezone, from, slots, chosen, onClose, onChoose}: Pick<OrderTimeProps, "way" | "timezone" | "from" | "slots" | "chosen"> & {onClose: () => void; onChoose: (slot: ScheduledFulfillmentWindow) => void}) {
  const days = useMemo(() => orderDays(slots, timezone, from), [slots, timezone, from]);
  const [slot, setSlot] = useState(chosen ?? slots[0]);
  const dayOf = (start: string) => days.find(({parts}) => parts.some((part) => part.slots.some((each) => each.start === start)));
  const [dayKey, setDayKey] = useState(() => dayOf(slot.start)?.key ?? days[0].key);
  const day = days.find(({key}) => key === dayKey) ?? days[0];
  return (
    <Dialog
      title={way === "pickup" ? "When will you pick it up?" : "When should it arrive?"}
      onClose={onClose}
      buttons={<button type="button" onClick={() => onChoose(slot)} className={`${mainButton} sm:flex-1`}>{slotName(slot, timezone)}</button>}
    >
      <p className="mt-1 text-[15px] text-slate-600">Times are where the store is.</p>
      <div role="group" aria-label="Day" className="-mx-5 mt-5 flex gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:-mx-7 sm:px-7">
        {days.map(({key, name, date, parts}) => (
          <button key={key} type="button" aria-pressed={key === day.key} onClick={() => { setDayKey(key); setSlot(parts[0].slots[0]); }} className={`shrink-0 rounded-xl border px-4 py-2.5 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 ${look(key === day.key)}`}>
            <b className="block text-[15px] font-semibold">{name}</b><span className="text-sm text-slate-600">{date}</span>
          </button>
        ))}
      </div>
      {day.parts.map(({title, slots: times}) => (
        <div key={title} role="group" aria-label={title} className="mt-6">
          <h3 className="font-bold">{title}</h3>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {times.map((each) => <button key={each.start} type="button" aria-pressed={each.start === slot.start} onClick={() => setSlot(each)} className={`h-11 whitespace-nowrap rounded-xl border px-2 text-sm font-medium tabular-nums outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 ${look(each.start === slot.start)}`}>{slotTime(each, timezone)}</button>)}
          </div>
        </div>
      ))}
    </Dialog>
  );
}
