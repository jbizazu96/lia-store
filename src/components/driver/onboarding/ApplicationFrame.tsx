"use client";

import type {ReactNode} from "react";
import Link from "next/link";
import {ChevronLeft, LogOut} from "lucide-react";
import {useRouter} from "next/navigation";
import {LogoTile, Road} from "@/components/auth/AuthPage";
import {accountLogoutService} from "@/services/auth/customerLogoutService";

const whiteRing = "outline-none focus-visible:ring-2 focus-visible:ring-white";

interface ApplicationFrameProps {
  title: string;
  text: string;
  /** A small line above the title, such as "Step 2 of 6". */
  label?: string;
  /** Shows the way back to all steps. */
  back?: boolean;
  children: ReactNode;
}

/** The orange top with the road, and white cards that start on it. */
export function ApplicationFrame({title, text, label, back = false, children}: ApplicationFrameProps) {
  const router = useRouter();
  const signOut = async () => {
    await accountLogoutService.logout();
    router.replace("/login");
  };

  return (
    <main className="min-h-dvh bg-slate-50 pb-[max(3rem,calc(env(safe-area-inset-bottom)+2rem))] text-slate-900">
      <header className="relative overflow-hidden bg-orange-700 text-white">
        <svg viewBox="0 0 600 320" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full overflow-visible"><Road /></svg>
        <div className="relative mx-auto max-w-2xl px-4 pb-36 pt-[max(1.25rem,calc(env(safe-area-inset-top)+0.75rem))] sm:px-6">
          <div className="flex items-center justify-between">
            {back
              ? <Link href="/onboarding" className={`-ml-2 inline-flex h-12 items-center gap-1 rounded-lg px-2 font-semibold ${whiteRing}`}><ChevronLeft aria-hidden="true" className="h-5 w-5" /> All steps</Link>
              : <LogoTile className="h-12 w-12 rounded-xl" />}
            <button type="button" onClick={() => void signOut()} className={`-mr-2 inline-flex h-12 items-center gap-2 rounded-lg px-2 text-sm font-semibold ${whiteRing}`}>
              <LogOut aria-hidden="true" className="h-4 w-4" /> Sign out
            </button>
          </div>
          {label && <p className="mt-5 text-sm font-semibold text-orange-50">{label}</p>}
          <h1 className={`${label ? "mt-1" : "mt-6"} text-balance text-3xl font-bold tracking-tight`}>{title}</h1>
          <p className="mt-2 max-w-md text-orange-50">{text}</p>
        </div>
      </header>
      <div className="relative mx-auto -mt-16 max-w-2xl space-y-4 px-4 sm:px-6">{children}</div>
    </main>
  );
}
