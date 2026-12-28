"use client";

import Link from "next/link";
import {AlertCircle, CheckCircle2, Clock, ExternalLink, LoaderCircle} from "lucide-react";
import {FormCard, focusRing} from "@/components/store/StoreFormFields";
import {useStripeConnection} from "@/hooks/useStripeConnection";
import type {StoreWorkspaceStore} from "@/services/store/storeWorkspaceClientService";
import type {StripeOnboardingStatus} from "@/types/stripeConnect";
import type {EditableSectionProps} from "./settingsSectionProps";
import {SettingsLoadError} from "./SettingsStates";

const TONES = {
  good: "border-green-200 bg-green-50 text-green-900",
  wait: "border-slate-200 bg-slate-50 text-slate-900",
  attention: "border-amber-200 bg-amber-50 text-amber-900",
  problem: "border-red-200 bg-red-50 text-red-900",
};

const STATUS: Record<StripeOnboardingStatus, {label: string; description: string; tone: keyof typeof TONES; button: string}> = {
  not_started: {label: "Stripe is not connected", description: "Connect Stripe to receive your earnings.", tone: "attention", button: "Connect Stripe"},
  in_progress: {label: "Setup is not finished", description: "Finish your Stripe setup to receive your earnings.", tone: "attention", button: "Continue setup"},
  pending_verification: {label: "Stripe is reviewing your details", description: "You don’t need to do anything right now.", tone: "wait", button: "View in Stripe"},
  action_required: {label: "Stripe needs more information", description: "Add it to start receiving payouts.", tone: "attention", button: "Continue setup"},
  complete: {label: "Stripe is connected", description: "You can take orders and receive payouts.", tone: "good", button: "Review in Stripe"},
  restricted: {label: "Your Stripe account is restricted", description: "Review it in Stripe to receive payouts again.", tone: "problem", button: "Review in Stripe"},
};

/* acct_1234567890 becomes acct_••••7890 */
function maskAccountId(accountId: string): string {
  return accountId.length <= 8 ? accountId : `${accountId.slice(0, 5)}••••${accountId.slice(-4)}`;
}

function accountDetails(store: StoreWorkspaceStore) {
  return [
    {label: "Transfers from LIA", value: store.stripeTransfersEnabled ? "On" : "Off"},
    {label: "Payouts to your bank", value: store.stripePayoutsEnabled ? "On" : "Off"},
    {label: "Stripe account", value: maskAccountId(store.stripeAccountId ?? "")},
  ];
}

export function PaymentSection({store, onChange}: Omit<EditableSectionProps, "errors">) {
  const {connecting, checking, statusError, connectError, checkStatus, openStripe} = useStripeConnection(store.id, onChange);
  const status = STATUS[store.stripeAccountStatus ?? "not_started"];
  const StatusIcon = status.tone === "good" ? CheckCircle2 : status.tone === "wait" ? Clock : AlertCircle;
  const buttonClass = `inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors disabled:opacity-60 ${focusRing} ${status.tone === "good" || status.tone === "wait" ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50" : "bg-orange-600 text-white hover:bg-orange-700"}`;

  return (
    <div className="space-y-5">
      <FormCard title="Stripe account" description="LIA uses Stripe to send you your earnings.">
        <div role="status" className={`flex items-start gap-3 rounded-xl border p-4 ${TONES[status.tone]}`}>
          <StatusIcon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{status.label}</p>
            <p className="mt-0.5 text-sm opacity-80">{status.description}</p>
          </div>
          {checking && <span className="flex shrink-0 items-center gap-1.5 text-xs"><LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /> Checking</span>}
        </div>

        {statusError && <SettingsLoadError message={statusError} onRetry={() => void checkStatus()} />}

        {store.stripeAccountId && (
          <dl className="divide-y divide-slate-100 text-sm">
            {accountDetails(store).map((detail) => (
              <div key={detail.label} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <dt className="text-slate-500">{detail.label}</dt>
                <dd className="font-medium text-slate-900">{detail.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {connectError && <p role="alert" className="text-sm font-medium text-red-700">{connectError}</p>}

        {store.stripeAccountId ? (
          <button type="button" onClick={() => void openStripe()} disabled={connecting || checking} className={buttonClass}>
            {connecting ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <ExternalLink aria-hidden="true" className="h-4 w-4" />}
            {connecting ? "Opening Stripe…" : status.button}
          </button>
        ) : (
          <Link href="/store/onboarding/stripe" className={buttonClass}>Set up Stripe</Link>
        )}
      </FormCard>

      <FormCard title="Payouts" description="Change your bank account and payout schedule in Stripe.">
        <Link href="/store/earnings/payouts" className={`rounded text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>See your payouts</Link>
      </FormCard>
    </div>
  );
}
