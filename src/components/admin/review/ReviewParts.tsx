import type {ReactNode} from "react";
import {CheckCircle, Circle, LoaderCircle} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

/* Pieces shared by the store and driver review pages. */

export const reviewCardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6";
const contactLink = "break-words rounded font-medium text-orange-700 outline-none hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500";

export function Fact({label, children}: {label: string; children: ReactNode}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-900">{children || "Not given"}</dd>
    </div>
  );
}

export function ContactFacts({email, phone, address}: {email: string; phone: string; address: string}) {
  return (
    <>
      <Fact label="Email">{email && <a href={`mailto:${email}`} className={contactLink}>{email}</a>}</Fact>
      <Fact label="Phone">{phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={contactLink}>{phone}</a>}</Fact>
      {/* A full address from Google can be followed by the same city and ZIP again. */}
      <Fact label="Address">{address.split(", USA,")[0]}</Fact>
    </>
  );
}

export function StateRow({on, label, note}: {on: boolean; label: string; note: string}) {
  return (
    <li className="flex items-start gap-3">
      <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${on ? "bg-green-600" : "bg-slate-300"}`} />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-900">{label}</span>
        <span className="block text-sm text-slate-500">{note}</span>
      </span>
    </li>
  );
}

export function CheckRow({done, label, note}: {done: boolean; label: string; note: string}) {
  const Icon = done ? CheckCircle : Circle;
  return (
    <li className="flex items-start gap-2.5">
      <Icon aria-hidden="true" className={`mt-0.5 h-4 w-4 shrink-0 ${done ? "text-green-700" : "text-slate-400"}`} />
      <span className="min-w-0 text-sm"><span className="font-medium text-slate-900">{label}</span> <span className="text-slate-500">{note}</span></span>
    </li>
  );
}

const ACTION_TONES = {
  primary: "bg-orange-600 text-white hover:bg-orange-700",
  plain: "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50",
  danger: "border border-slate-200 bg-white text-red-700 hover:border-red-200 hover:bg-red-50",
};

interface ActionButtonProps {
  label: string;
  tone: keyof typeof ACTION_TONES;
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
}

export function ActionButton({label, tone, busy, disabled, onClick}: ActionButtonProps) {
  return (
    <button type="button" disabled={disabled || busy} onClick={onClick} className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:opacity-50 ${ACTION_TONES[tone]} ${focusRing}`}>
      {busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {label}
    </button>
  );
}
