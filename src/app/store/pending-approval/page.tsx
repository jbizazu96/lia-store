"use client";
/* eslint-disable react-hooks/set-state-in-effect -- the entry effect initializes status before attaching the live listener */

import {useCallback, useEffect, useMemo, useState} from "react";
import {doc, onSnapshot} from "firebase/firestore";
import {
  Check,
  CheckCircle2,
  Clock3,
  FilePenLine,
  LogOut,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {useRouter} from "next/navigation";
import {RoleGuard} from "@/components/auth/RoleGuard";
import {StatusPage, statusPrimaryButton, statusSecondaryButton} from "@/components/store/onboarding/StatusPage";
import {BrandedLoader} from "@/components/ui/BrandedLoader";
import {auth, db} from "@/lib/firebase";
import {customerLogoutService} from "@/services/auth/customerLogoutService";
import {
  storeWorkspaceClientService,
  type StoreWorkspaceEntry,
} from "@/services/store/storeWorkspaceClientService";

type StoreLifecycle = NonNullable<StoreWorkspaceEntry["store"]>;

const REVIEW_STEPS = [
  {title: "Application sent", text: "We have everything you filled in."},
  {title: "LIA reviews it", text: "We check your details and photos."},
  {title: "You add your products", text: "Your dashboard opens so you can get ready."},
  {title: "Customers can find you", text: "LIA turns your store on as a separate, final step."},
];

function ReviewSteps() {
  return (
    <ol className="mt-6">
      {REVIEW_STEPS.map(({title, text}, index) => (
        <li key={title} aria-current={index === 1 ? "step" : undefined} className="relative flex gap-4 pb-5 last:pb-0">
          {index < REVIEW_STEPS.length - 1 && <span aria-hidden="true" className={`absolute bottom-0 left-[15px] top-8 border-l-2 border-dashed ${index === 0 ? "border-orange-500" : "border-slate-300"}`} />}
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${index === 0 ? "bg-green-100 text-green-700" : index === 1 ? "bg-orange-600 text-white ring-4 ring-orange-100" : "bg-slate-100 text-slate-600"}`}>
            {index === 0 ? <Check aria-label="Done" strokeWidth={3} className="h-4 w-4" /> : index + 1}
          </span>
          <span>
            <span className={`block leading-8 ${index === 1 ? "font-bold text-slate-900" : "font-medium text-slate-800"}`}>{title}</span>
            <span className="block text-sm text-slate-500">{text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function PendingApprovalContent() {
  const router = useRouter();
  const [store, setStore] = useState<StoreLifecycle | null>(null);
  const [loading, setLoading] = useState(true);
  const [reopening, setReopening] = useState(false);
  const [error, setError] = useState("");

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const entry = await storeWorkspaceClientService.getEntry(true);
      if (!entry.hasStore || !entry.store) {
        router.replace("/store/onboarding/owner");
        return;
      }
      if (!entry.store.onboardingCompleted && entry.store.status !== "rejected") {
        router.replace(`/store/onboarding/${entry.store.onboardingStep || "owner"}`);
        return;
      }
      if (entry.store.isApproved) {
        router.replace("/store/dashboard");
        return;
      }
      setStore(entry.store);
    } catch (loadError) {
      console.error("Unable to load store application status:", loadError);
      setError("We could not load your application status. Your application has not been changed.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    return onSnapshot(doc(db, "storeWorkspaceStatuses", user.uid), (snapshot) => {
      if (!snapshot.exists()) return;
      const status = snapshot.data();
      const lifecycleStatus = ["draft", "pending_review", "approved", "rejected", "suspended"]
        .includes(status.status) ? status.status as StoreLifecycle["status"] : null;
      if (status.isApproved === true) {
        router.replace("/store/dashboard");
        return;
      }
      if (status.onboardingCompleted !== true && status.status !== "rejected") {
        router.replace(`/store/onboarding/${typeof status.onboardingStep === "string" ? status.onboardingStep : "owner"}`);
        return;
      }
      setStore((current) => current ? {
        ...current,
        isApproved: false,
        isActive: status.isActive === true,
        onboardingCompleted: status.onboardingCompleted === true,
        onboardingStep: typeof status.onboardingStep === "string" ? status.onboardingStep : current.onboardingStep,
        status: lifecycleStatus ?? current.status,
        rejectionReason: Object.hasOwn(status, "rejectionReason")
          ? typeof status.rejectionReason === "string" ? status.rejectionReason : null
          : current.rejectionReason,
        suspensionReason: Object.hasOwn(status, "suspensionReason")
          ? typeof status.suspensionReason === "string" ? status.suspensionReason : null
          : current.suspensionReason,
        approvalRevoked: Object.hasOwn(status, "approvalRevoked")
          ? status.approvalRevoked === true
          : current.approvalRevoked,
      } : current);
    }, (listenerError) => {
      console.error("Unable to listen for store approval updates:", listenerError);
      setError("Live approval updates are temporarily unavailable. Select “Check again” to refresh your status.");
    });
  }, [router]);

  const presentation = useMemo(() => {
    if (store?.status === "rejected") return {
      icon: FilePenLine,
      tone: "problem" as const,
      title: "A few changes are needed",
      message: "We couldn’t approve your application yet. Read the reason below, fix it, and send it again.",
      reason: store.rejectionReason,
    };
    if (store?.status === "suspended") return {
      icon: ShieldAlert,
      tone: "problem" as const,
      title: "Your store is suspended",
      message: "You can’t use your store workspace right now. Contact LIA Support if you have questions or think this needs another look.",
      reason: store.suspensionReason,
    };
    if (store?.approvalRevoked) return {
      icon: RefreshCw,
      tone: "brand" as const,
      title: "We’re reviewing your store again",
      message: "Customers can’t see your store, and you can’t open your workspace, until LIA approves it again.",
      reason: null,
    };
    if (store?.isApproved) return {
      icon: CheckCircle2,
      tone: "success" as const,
      title: "Your store is approved",
      message: "Opening your dashboard now.",
      reason: null,
    };
    return {
      icon: Clock3,
      tone: "brand" as const,
      title: "Thanks! We’re reviewing your store",
      message: "There’s nothing more to do right now. This page opens your dashboard by itself once you’re approved.",
      reason: null,
      showSteps: true,
    };
  }, [store]);

  const reopenApplication = async () => {
    setReopening(true);
    setError("");
    try {
      const result = await storeWorkspaceClientService.reopenRejectedApplication();
      router.replace(`/store/onboarding/${result.onboardingStep || "owner"}`);
    } catch (reopenError) {
      console.error("Unable to reopen rejected store application:", reopenError);
      setError(reopenError instanceof Error ? reopenError.message : "The application could not be reopened.");
      setReopening(false);
    }
  };

  const signOut = async () => {
    await customerLogoutService.logout();
    router.replace("/login");
  };

  if (loading && !store) return <BrandedLoader message="Loading application status" />;

  return (
    <StatusPage
      icon={presentation.icon}
      tone={presentation.tone}
      title={presentation.title}
      message={presentation.message}
      actions={
        <>
          {store?.status === "rejected" && (
            <button type="button" disabled={reopening} onClick={() => void reopenApplication()} className={statusPrimaryButton}>
              <FilePenLine aria-hidden="true" className="h-4 w-4" /> {reopening ? "Opening…" : "Fix and send again"}
            </button>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => void loadStatus()} disabled={loading} className={statusSecondaryButton}>
              <RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Check again
            </button>
            <button type="button" onClick={() => void signOut()} className={statusSecondaryButton}>
              <LogOut aria-hidden="true" className="h-4 w-4" /> Sign out
            </button>
          </div>
        </>
      }
    >
      {presentation.showSteps && <ReviewSteps />}
      {presentation.reason && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-800">Reason from LIA</p>
          <p className="mt-1 leading-6 text-red-900">{presentation.reason}</p>
        </div>
      )}
      {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    </StatusPage>
  );
}

export default function PendingApprovalPage() {
  return <RoleGuard allowedAccountTypes={["store_owner"]}><PendingApprovalContent /></RoleGuard>;
}
