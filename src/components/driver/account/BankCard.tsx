"use client";

import {useState} from "react";
import {CheckCircle2, CircleAlert, Clock3} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {driverStripeConnectClientService} from "@/services/payment/driverStripeConnectClientService";
import type {DriverWorkspaceSummary} from "@/types/driverWorkspace";
import {bankTodo} from "@/utils/driverTodos";

const LOOKS = {
  ready: {icon: CheckCircle2, color: "bg-green-50 text-green-700"},
  fix: {icon: CircleAlert, color: "bg-red-50 text-red-700"},
  soon: {icon: Clock3, color: "bg-amber-50 text-amber-700"},
  wait: {icon: Clock3, color: "bg-amber-50 text-amber-700"},
};

/** Whether the driver can be paid, and the way to Stripe. */
export function BankCard({stripe, onChecked}: {stripe: DriverWorkspaceSummary["stripe"]; onChecked: () => Promise<void>}) {
  const [busy, setBusy] = useState<"open" | "check" | null>(null);
  const [error, setError] = useState("");
  const todo = bankTodo(stripe);
  const started = Boolean(stripe.status) && stripe.status !== "not_started";
  const {icon: Icon, color} = LOOKS[todo?.kind ?? "ready"];

  const run = async (kind: "open" | "check", task: () => Promise<void>) => {
    setBusy(kind);
    setError("");
    try {
      await task();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Stripe could not be reached. Please try again.");
    }
    setBusy(null);
  };
  const openStripe = () => run("open", async () => {
    await driverStripeConnectClientService.createOrRetrieveAccount();
    window.location.assign((await driverStripeConnectClientService.createOnboardingLink()).onboarding.url);
  });
  const check = () => run("check", async () => {
    await driverStripeConnectClientService.getAccountStatus();
    await onChecked();
  });

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${color}`}><Icon aria-hidden="true" className="h-5 w-5" /></span>
        <div>
          <h2 className="font-semibold text-slate-900">{todo?.title ?? "Your bank is connected"}</h2>
          <p className="mt-0.5 text-sm text-slate-600">{todo?.note ?? "LIA can pay you."}</p>
        </div>
      </div>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{error}</p>}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button type="button" disabled={busy !== null} onClick={() => void openStripe()} className={`h-12 rounded-xl px-6 font-semibold transition-colors disabled:opacity-60 ${focusRing} ${todo?.kind === "fix" ? "bg-orange-600 text-white hover:bg-orange-700" : "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"}`}>
          {busy === "open" ? "Opening Stripe…" : !started ? "Connect with Stripe" : todo?.kind === "fix" ? "Continue on Stripe" : "Change it on Stripe"}
        </button>
        {started && todo && <button type="button" disabled={busy !== null} onClick={() => void check()} className={`h-12 rounded-xl border border-slate-200 bg-white px-6 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}>{busy === "check" ? "Checking…" : "Check again"}</button>}
      </div>
    </section>
  );
}
