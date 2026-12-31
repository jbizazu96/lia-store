"use client";

import {createContext, useCallback, useContext, useEffect, useState, type ReactNode} from "react";
import {RefreshCw, TriangleAlert} from "lucide-react";
import {usePathname, useRouter} from "next/navigation";
import {StatusPage, statusPrimaryButton} from "@/components/store/onboarding/StatusPage";
import {BrandedLoader} from "@/components/ui/BrandedLoader";
import {useAuth} from "@/context/AuthContext";
import {wakeDriverPage} from "@/services/driver/driverHeadStart";
import {driverOnboardingService} from "@/services/driver/driverOnboardingService";
import {driverStripeConnectClientService} from "@/services/payment/driverStripeConnectClientService";
import type {DriverOnboardingDraft} from "@/types/driverOnboarding";
import {applicationSteps} from "@/utils/driverApplication";

interface DriverApplication {
  draft: DriverOnboardingDraft;
  /** Shows what the server answered after a step was saved. */
  saved: (draft: DriverOnboardingDraft) => void;
  /** Loads it again, while the page stays as it is. */
  refresh: () => Promise<void>;
}

const DriverApplicationContext = createContext<DriverApplication | null>(null);

export function useDriverApplication(): DriverApplication {
  const value = useContext(DriverApplicationContext);
  if (!value) throw new Error("useDriverApplication needs DriverApplicationProvider.");
  return value;
}

/** Where someone belongs who has already sent the application. */
function placeAfterSending({onboardingCompleted, isApproved, status}: DriverOnboardingDraft, pathname: string): string | null {
  /* Stripe brings approved drivers back to the application too. */
  if (isApproved && status === "approved") return pathname === "/onboarding/stripe" ? "/settings/bank" : "/dashboard";
  return onboardingCompleted ? "/pending-approval" : null;
}

const cameBackFromStripe = () => new URLSearchParams(window.location.search).get("stripe") === "return";

/** Loads the application once for all its pages, so that moving between them is instant. */
export function DriverApplicationProvider({children}: {children: ReactNode}) {
  const {user} = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [draft, setDraft] = useState<DriverOnboardingDraft | null>(null);
  const [failed, setFailed] = useState(false);

  /* Only the first answer says what LIA asks for. */
  const saved = useCallback((next: DriverOnboardingDraft) => {
    setDraft((shown) => ({...next, applicationPolicy: next.applicationPolicy ?? shown?.applicationPolicy}));
  }, []);
  const refresh = useCallback(async () => saved(await driverOnboardingService.getDraft(true)), [saved]);

  const open = useCallback(async () => {
    setFailed(false);
    try {
      const returned = cameBackFromStripe();
      /* This also saves Stripe's newest answer. Without it, the page shows the last known one. */
      if (returned) await driverStripeConnectClientService.getAccountStatus().catch(() => undefined);
      const loaded = await driverOnboardingService.getDraft(returned);
      saved(loaded);
      const connected = applicationSteps(loaded).some(({step, state}) => step === "stripe" && state === "done");
      if (returned && connected && !placeAfterSending(loaded, "/onboarding/stripe")) router.replace("/onboarding");
    } catch {
      setFailed(true);
    }
  }, [router, saved]);

  useEffect(() => {
    if (user) queueMicrotask(() => void open());
  }, [open, user]);

  const elsewhere = draft && placeAfterSending(draft, pathname);
  useEffect(() => {
    if (elsewhere) router.replace(elsewhere);
  }, [elsewhere, router]);

  useEffect(() => wakeDriverPage(pathname), [pathname]);

  if (draft && !elsewhere) {
    return <DriverApplicationContext value={{draft, saved, refresh}}>{children}</DriverApplicationContext>;
  }
  if (failed) return (
    <StatusPage icon={TriangleAlert} tone="problem" title="We couldn’t open your application" message="Your answers are still saved. Check your internet and try again." actions={
      <button type="button" onClick={() => void open()} className={statusPrimaryButton}><RefreshCw aria-hidden="true" className="h-4 w-4" /> Try again</button>
    } />
  );
  return <BrandedLoader message="Opening your application" />;
}
