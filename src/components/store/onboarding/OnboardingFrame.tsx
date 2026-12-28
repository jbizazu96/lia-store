import type {ReactNode} from "react";
import {Check, FileSignature, Landmark, LogOut, Store, UserRound, type LucideIcon} from "lucide-react";
import {BrandBackdrop, LogoTile} from "@/components/auth/AuthPage";
import {ONBOARDING_STEPS, type StoreOnboardingStep} from "@/types/storeOnboarding";

const STEP_INFO: Partial<Record<StoreOnboardingStep, {label: string; icon: LucideIcon}>> = {
  owner: {label: "About you", icon: UserRound},
  "store-information": {label: "Your store", icon: Store},
  agreement: {label: "Agreement", icon: FileSignature},
  stripe: {label: "Payouts", icon: Landmark},
};

const whiteRing = "outline-none focus-visible:ring-2 focus-visible:ring-white";

interface OnboardingFrameProps {
  step: StoreOnboardingStep;
  title: string;
  subtitle: string;
  /** "store" or "restaurant". */
  noun: string;
  onOpenStep: (step: StoreOnboardingStep) => void;
  onSignOut: () => void;
  children: ReactNode;
}

/**
 * The frame around every onboarding page. Desktop shows the steps as stops
 * along the LIA road; phones and tablets show a short progress line instead.
 */
export function OnboardingFrame({step, title, subtitle, noun, onOpenStep, onSignOut, children}: OnboardingFrameProps) {
  const current = Math.max(0, ONBOARDING_STEPS.indexOf(step));
  const labelFor = (item: StoreOnboardingStep) => item === "store-information" ? `Your ${noun}` : STEP_INFO[item]?.label;
  const progress = `Step ${current + 1} of ${ONBOARDING_STEPS.length}`;

  return (
    <main className="relative min-h-dvh bg-orange-700 lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] lg:bg-slate-50">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-orange-700 p-10 text-white lg:flex">
        <LogoTile className="h-16 w-16 rounded-2xl" />
        <p className="mt-8 text-balance text-3xl font-bold leading-tight tracking-tight">Let’s open your {noun}</p>

        <nav aria-label="Sign-up steps" className="relative my-8">
          {/* Stops are 88px apart and step right by 32px, so the road can meet each one. */}
          <svg viewBox="0 0 304 336" aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-[21rem] w-[19rem] overflow-visible">
            {["stroke-orange-600", "stroke-orange-200"].map((color, index) => (
              <path key={color} d="M24 24 C 24 68, 56 68, 56 112 C 56 156, 24 156, 24 200 C 24 244, 56 244, 56 288 C 56 380, 0 420, -60 470" fill="none" strokeLinecap="round" strokeWidth={index ? 2.5 : 40} strokeDasharray={index ? "9 11" : undefined} className={color} />
            ))}
          </svg>
          <ol className="relative">
            {ONBOARDING_STEPS.map((item, index) => {
              const Icon = STEP_INFO[item]?.icon ?? Store;
              const done = index < current;
              const active = index === current;
              const content = (
                <>
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${active ? "bg-white text-orange-700 ring-4 ring-white/30" : done ? "bg-white text-green-700" : "bg-orange-800 text-orange-100"}`}>
                    {done ? <Check aria-hidden="true" strokeWidth={3} className="h-6 w-6" /> : <Icon aria-hidden="true" className="h-6 w-6" />}
                  </span>
                  <span className="text-left">
                    <span className={`block ${active ? "text-lg font-bold" : "font-medium"}`}>{labelFor(item)}</span>
                    <span className="block text-sm text-orange-50">{done ? "Done · Edit" : active ? "You’re here" : "Next"}</span>
                  </span>
                </>
              );
              const row = `flex h-12 items-center gap-5 ${index % 2 ? "ml-8" : ""}`;
              return (
                <li key={item} aria-current={active ? "step" : undefined} className="h-[5.5rem] last:h-12">
                  {done
                    ? <button type="button" onClick={() => onOpenStep(item)} className={`${row} rounded-full pr-4 hover:underline ${whiteRing}`}>{content}</button>
                    : <span className={row}>{content}</span>}
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="relative mt-auto pt-4">
          <p className="text-sm text-orange-50">We save your answers after each step, so you can stop and come back.</p>
          <button type="button" onClick={onSignOut} className={`mt-3 inline-flex h-10 items-center gap-2 rounded-lg text-sm font-semibold hover:underline ${whiteRing}`}>
            <LogOut aria-hidden="true" className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      <BrandBackdrop className="lg:hidden" />

      <div className="relative mx-auto w-full max-w-2xl px-4 pb-[max(3.5rem,calc(env(safe-area-inset-bottom)+2rem))] pt-[max(1.5rem,calc(env(safe-area-inset-top)+1rem))] lg:px-8 lg:py-12">
        <header className="mb-6 text-white lg:mb-8 lg:text-slate-900">
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <LogoTile className="h-14 w-14 rounded-2xl" />
            <button type="button" onClick={onSignOut} className={`inline-flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold ${whiteRing}`}>
              <LogOut aria-hidden="true" className="h-4 w-4" /> Sign out
            </button>
          </div>
          <div aria-hidden="true" className="mb-4 flex gap-1.5 lg:hidden">
            {ONBOARDING_STEPS.map((item, index) => <span key={item} className={`h-1.5 flex-1 rounded-full ${index <= current ? "bg-white" : "bg-white/30"}`} />)}
          </div>
          <p className="text-sm font-semibold text-orange-50 lg:text-orange-700">{progress}</p>
          <h1 className="mt-1 text-balance text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1.5 text-orange-50 lg:text-slate-500">{subtitle}</p>
        </header>
        {children}
      </div>
    </main>
  );
}
