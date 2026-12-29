import {normalizeUsState} from "@shared/utils/usState";

/* Changing a name allows less than registering does; both are the server's limits. */
export const MAX_DISPLAY_NAME = 80;

export function profileError(fullName: string, phone: string, maxName = 100): string {
  if (!fullName.trim()) return "Enter your full name.";
  if (fullName.trim().length > maxName) return `Use no more than ${maxName} characters for your name.`;
  if (phone.replace(/\D/g, "").length !== 10) return "Enter a complete 10-digit phone number.";
  return "";
}

export function emailError(email: string): string {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? "" : "Enter a valid email address.";
}

export function addressError(address: {street: string; city: string; state: string; zip: string}): string {
  if (!address.street.trim()) return "Enter your street address.";
  if (!address.city.trim()) return "Enter your city.";
  if (!normalizeUsState(address.state)) return "Enter a US state, such as IA or Iowa.";
  if (!/^\d{5}(-\d{4})?$/.test(address.zip.trim())) return "Enter a 5-digit ZIP code.";
  return "";
}

/* "AM" for "Ana Maria Mukendi Mbuyi": the first two names. */
export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => [...word][0] ?? "").join("").toUpperCase();
}
