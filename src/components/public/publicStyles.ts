import {focusRing} from "@/components/store/StoreFormFields";

/* Buttons shared by the public website pages. */
const button = "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 font-semibold transition-colors";
const whiteRing = "outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-orange-700";

export const primaryButton = `${button} bg-orange-600 text-white hover:bg-orange-700 ${focusRing}`;
export const secondaryButton = `${button} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 ${focusRing}`;
/** For use on the orange background. */
export const whiteButton = `${button} bg-white text-orange-700 hover:bg-orange-50 ${whiteRing}`;
export const outlineButton = `${button} border border-white/60 text-white hover:bg-white/10 ${whiteRing}`;
export const textLink = `rounded font-semibold text-orange-700 hover:underline ${focusRing}`;
