"use client";

import {FieldError, FormCard, focusRing, inputClass} from "@/components/store/StoreFormFields";
import {DateInput} from "@/components/ui/DateInput";
import type {StoreWorkspaceStore} from "@/services/store/storeWorkspaceClientService";
import {setDayOpen} from "@/utils/storeSettings";

/* Phones open the picker from anywhere in the box, so its icon is left out there. */
const timePlace = "flex-1 sm:w-36 sm:flex-none";

type ScheduleDay = StoreWorkspaceStore["schedule"][number];

/* Used by both settings and onboarding, so it asks only for the hours. */
interface StoreScheduleProps {
  store: {schedule: ScheduleDay[]};
  onChange: (values: {schedule: ScheduleDay[]}) => void;
  errors: {schedule?: string};
}

export function StoreSchedule({store, onChange, errors}: StoreScheduleProps) {
  const {schedule} = store;
  const openCount = schedule.filter((day) => !day.isClosed).length;
  const firstOpen = schedule.find((day) => !day.isClosed);
  const sameHours = !firstOpen || schedule.every((day) => day.isClosed || (day.open === firstOpen.open && day.close === firstOpen.close));

  const updateDay = (name: string, change: (day: ScheduleDay) => ScheduleDay) =>
    onChange({schedule: schedule.map((day) => day.day === name ? change(day) : day)});

  return (
    <FormCard title="Weekly hours" description={`Open ${openCount} ${openCount === 1 ? "day" : "days"} a week. Customers can order on LIA until a little before you close.`}>
      <ul className="divide-y divide-slate-100">
        {schedule.map((day) => (
          <li key={day.day} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[8rem_auto_1fr]">
            <span className="text-sm font-medium text-slate-900">{day.day}</span>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
              <span className="relative h-6 w-11 shrink-0">
                <input type="checkbox" role="switch" aria-label={`Open on ${day.day}`} checked={!day.isClosed} onChange={(event) => updateDay(day.day, (current) => setDayOpen(current, event.target.checked))} className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0" />
                <span aria-hidden="true" className="absolute inset-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-orange-600 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500 peer-focus-visible:ring-offset-2" />
                <span aria-hidden="true" className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5" />
              </span>
              <span className="w-12">{day.isClosed ? "Closed" : "Open"}</span>
            </label>
            {!day.isClosed && (
              <div className="col-span-2 flex items-center gap-2 sm:col-span-1 sm:justify-end">
                <DateInput type="time" aria-label={`${day.day} opening time`} value={day.open} onChange={(event) => updateDay(day.day, (current) => ({...current, open: event.target.value}))} wrapperClassName={timePlace} className={inputClass} />
                <span className="text-sm text-slate-500">to</span>
                <DateInput type="time" aria-label={`${day.day} closing time`} value={day.close} onChange={(event) => updateDay(day.day, (current) => ({...current, close: event.target.value}))} wrapperClassName={timePlace} className={inputClass} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {errors.schedule && <FieldError id="schedule-error">{errors.schedule}</FieldError>}
      {firstOpen && !sameHours && (
        <button type="button" onClick={() => onChange({schedule: schedule.map((day) => day.isClosed ? day : {...day, open: firstOpen.open, close: firstOpen.close})})} className={`rounded text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>
          Use {firstOpen.day}’s hours for every open day
        </button>
      )}
    </FormCard>
  );
}
