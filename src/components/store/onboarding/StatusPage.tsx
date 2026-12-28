import type {ReactNode} from "react";
import type {LucideIcon} from "lucide-react";
import {BrandBackdrop, LogoTile} from "@/components/auth/AuthPage";
import {focusRing} from "@/components/store/StoreFormFields";

export const statusPrimaryButton = `inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`;
export const statusSecondaryButton = `inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 ${focusRing}`;

const TONES = {
  brand: "bg-orange-100 text-orange-700",
  success: "bg-green-100 text-green-700",
  problem: "bg-red-100 text-red-700",
};

interface StatusPageProps {
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  title: string;
  message: string;
  children?: ReactNode;
  actions: ReactNode;
}

/** One message on the brand background, such as "We're reviewing your store". */
export function StatusPage({icon: Icon, tone = "brand", title, message, children, actions}: StatusPageProps) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-orange-700 px-4 py-10">
      <BrandBackdrop />
      <LogoTile className="relative mb-6 h-16 w-16 rounded-2xl" />
      <section className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl shadow-orange-950/30 sm:p-8">
        <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${TONES[tone]}`}><Icon aria-hidden="true" className="h-7 w-7" /></span>
        <h1 className="mt-5 text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        <p className="mt-2 leading-7 text-slate-600">{message}</p>
        {children}
        <div className="mt-7 flex flex-col gap-3">{actions}</div>
      </section>
    </main>
  );
}
