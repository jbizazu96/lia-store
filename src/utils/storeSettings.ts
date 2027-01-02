import {getStoreScheduleValidationError, STORE_SCHEDULE_DAYS} from "@/services/store/storeScheduleValidation";
import {readWebsite} from "@/utils/website";
import type {StoreWorkspaceStore} from "@/services/store/storeWorkspaceClientService";

export type SavableSettingsSection = "profile" | "business" | "schedule" | "fulfillment" | "notifications";
export type StoreSettingsErrors = Partial<Record<keyof StoreWorkspaceStore, string>>;
type ScheduleDay = StoreWorkspaceStore["schedule"][number];

export const SAVABLE_SECTIONS: SavableSettingsSection[] = ["profile", "business", "schedule", "fulfillment", "notifications"];

/* What the owner can edit in each section. */
const EDITABLE_FIELDS: Record<SavableSettingsSection, Array<keyof StoreWorkspaceStore>> = {
  profile: ["name", "email", "phone", "description", "websiteUrl", "address", "city", "state", "zip"],
  business: ["businessType", "registeredName", "ein", "businessStructure"],
  schedule: ["schedule"],
  fulfillment: ["pickupEnabled", "pickupPreparationMinutes", "pickupInstructions", "scheduledPickupEnabled", "scheduledDeliveryEnabled", "scheduledOrdersPerSlot", "fulfillmentTimezone"],
  notifications: ["orderNotifications", "paymentNotifications", "productStockNotifications", "emailNotifications", "pushNotifications"],
};

/* What the server fills in from the address the owner typed. */
const LOCATION_FIELDS: Array<keyof StoreWorkspaceStore> = ["country", "formattedAddress", "latitude", "longitude", "placeId"];

/** Stripe and image fields refresh on their own, so only editable fields count as a change. */
export function sectionHasChanges(section: SavableSettingsSection, current: StoreWorkspaceStore, saved: StoreWorkspaceStore): boolean {
  if (section === "schedule") return JSON.stringify(scheduleToSave(current.schedule)) !== JSON.stringify(scheduleToSave(saved.schedule));
  return EDITABLE_FIELDS[section].some((field) => JSON.stringify(current[field]) !== JSON.stringify(saved[field]));
}

/** Takes one section from `source` and leaves edits in other sections alone. */
export function copySection(target: StoreWorkspaceStore, source: StoreWorkspaceStore, section: SavableSettingsSection): StoreWorkspaceStore {
  const fields = section === "profile" ? [...EDITABLE_FIELDS.profile, ...LOCATION_FIELDS] : EDITABLE_FIELDS[section];
  const next = {...target};
  for (const field of fields) Object.assign(next, {[field]: source[field]});
  return next;
}

/** The same rules the server applies, so problems show next to the field. */
export function storeSettingsErrors(section: SavableSettingsSection, store: StoreWorkspaceStore): StoreSettingsErrors {
  const errors: StoreSettingsErrors = {};
  const need = (field: "name" | "phone" | "description" | "address" | "city" | "state" | "businessType" | "registeredName" | "businessStructure", message: string) => {
    if (!store[field]?.trim()) errors[field] = message;
  };
  const range = (field: "pickupPreparationMinutes" | "scheduledOrdersPerSlot", min: number, max: number) => {
    const value = store[field];
    if (!Number.isInteger(value) || value < min || value > max) errors[field] = `Enter a whole number from ${min} to ${max}.`;
  };

  if (section === "profile") {
    need("name", "Enter a name.");
    need("phone", "Enter a phone number.");
    need("description", "Write a short description.");
    if (readWebsite(store.websiteUrl) === null) errors.websiteUrl = "Enter a full address, like www.example.com, or leave it empty.";
    need("address", "Enter the street address.");
    need("city", "Enter the city.");
    need("state", "Choose a state.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(store.email.trim())) errors.email = "Enter a valid email address.";
    if (!/^\d{5}(?:-\d{4})?$/.test(store.zip.trim())) errors.zip = "Enter a 5-digit ZIP code.";
  } else if (section === "business") {
    need("businessType", "Choose a business type.");
    need("registeredName", "Enter the registered name.");
    need("businessStructure", "Choose a structure.");
    if (store.ein?.trim() && store.ein.replace(/\D/g, "").length !== 9) errors.ein = "An EIN has 9 digits, like 12-3456789.";
  } else if (section === "schedule") {
    const problem = getStoreScheduleValidationError(store.schedule);
    if (problem) errors.schedule = problem;
  } else if (section === "fulfillment") {
    range("pickupPreparationMinutes", 5, 240);
    range("scheduledOrdersPerSlot", 1, 100);
  }
  return errors;
}

/** Typical hours for a store that has never saved any. */
export function defaultSchedule(): ScheduleDay[] {
  return STORE_SCHEDULE_DAYS.map((day) => day === "Sunday"
    ? {day, open: "00:00", close: "00:00", isClosed: true}
    : {day, open: day === "Saturday" ? "10:00" : "09:00", close: day === "Saturday" ? "16:00" : "18:00", isClosed: false});
}

/** Opening a day again keeps the hours it had, if it had any. */
export function setDayOpen(day: ScheduleDay, open: boolean): ScheduleDay {
  if (!open) return {...day, isClosed: true};
  const hasHours = day.open !== day.close;
  return {...day, isClosed: false, ...(hasHours ? {} : {open: "09:00", close: "18:00"})};
}

/** Closed days are saved without hours. */
export function scheduleToSave(schedule: ScheduleDay[]): ScheduleDay[] {
  return schedule.map((day) => day.isClosed ? {...day, open: "00:00", close: "00:00"} : day);
}

const FIELD_LABELS: Record<string, string> = {
  ein: "EIN", websiteUrl: "Website", zip: "ZIP code", schedule: "Weekly hours", fulfillmentTimezone: "Time zone",
  registeredName: "Registered name", scheduledOrdersPerSlot: "Orders per time slot", pickupPreparationMinutes: "Preparation time",
};
/* Values worked out from the address, not typed by anyone. */
const LOCATION_DETAILS = /^(country|formattedAddress|latitude|longitude|placeId|.*[zZ]one(Id|Name|AssignmentSource|ReviewRequired))$/;

/** Turns saved field names such as "productStockNotifications" into words. */
export function changedFieldLabels(fields: string[]): string[] {
  return [...new Set(fields.map((field) => {
    if (FIELD_LABELS[field]) return FIELD_LABELS[field];
    if (LOCATION_DETAILS.test(field)) return "Location";
    const words = field.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ").toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
  }))];
}
