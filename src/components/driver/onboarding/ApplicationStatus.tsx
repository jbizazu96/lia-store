"use client";

import {useCallback, useEffect, useState} from "react";
import {doc, onSnapshot} from "firebase/firestore";
import {ArrowRight, Check, CircleAlert, Clock3, RefreshCw, TriangleAlert} from "lucide-react";
import {useRouter} from "next/navigation";
import {BankCard} from "@/components/driver/account/BankCard";
import {DocumentForm} from "@/components/driver/documents/DocumentForm";
import {StatusPage, statusPrimaryButton} from "@/components/store/onboarding/StatusPage";
import {focusRing} from "@/components/store/StoreFormFields";
import {BrandedLoader} from "@/components/ui/BrandedLoader";
import {useAuth} from "@/context/AuthContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {db} from "@/lib/firebase";
import {driverOnboardingService} from "@/services/driver/driverOnboardingService";
import {driverWorkspaceClientService} from "@/services/driver/driverWorkspaceClientService";
import type {DriverOnboardingDraft} from "@/types/driverOnboarding";
import type {DriverDocumentStatus} from "@/types/driverWorkspace";
import {applicationDocuments, applicationPolicy, applicationStripe} from "@/utils/driverApplication";
import {bankTodo, documentState, type DocumentState} from "@/utils/driverTodos";
import {ApplicationFrame} from "./ApplicationFrame";

const cardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6";
const DOCUMENT_TITLES: Record<string, string> = {"Driver license": "Driver’s license", "Vehicle insurance": "Insurance", "Vehicle registration": "Registration"};

type Look = "done" | "wait" | "fix";
const LOOKS = {
  done: {icon: Check, color: "bg-green-100 text-green-700"},
  wait: {icon: Clock3, color: "bg-amber-50 text-amber-700"},
  fix: {icon: CircleAlert, color: "bg-red-50 text-red-700"},
};
const DOCUMENT_LOOKS: Record<DocumentState, {look: Look; text: string}> = {
  approved: {look: "done", text: "Approved"},
  soon: {look: "done", text: "Approved"},
  checking: {look: "wait", text: "LIA is checking it"},
  refused: {look: "fix", text: "LIA needs a new photo."},
  ended: {look: "fix", text: "It has ended. Send the new one."},
  missing: {look: "fix", text: "LIA needs a photo of it."},
};

function CheckRow({look, title, text, action}: {look: Look; title: string; text: string; action?: () => void}) {
  const {icon: Icon, color} = LOOKS[look];
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5 first:pt-0 last:pb-0">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${color}`}><Icon aria-hidden="true" className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1 basis-40">
        <span className="block font-medium text-slate-900">{title}</span>
        <span className="block break-words text-sm text-slate-600">{text}</span>
      </span>
      {action && <button type="button" aria-label={`Send your ${title.toLowerCase()} again`} onClick={action} className={`h-11 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-700 ${focusRing}`}>Send it again</button>}
    </li>
  );
}

/** What LIA and Stripe have checked so far. */
function Checks({draft, onChanged}: {draft: DriverOnboardingDraft; onChanged: () => Promise<void>}) {
  const {showSuccess} = useSuccessToast();
  const [sending, setSending] = useState<DriverDocumentStatus | null>(null);
  const needsBank = applicationPolicy(draft).requireStripeAccount;
  const stripe = applicationStripe(draft);
  const bank = bankTodo(stripe);

  return (
    <>
      <section className={cardClass}>
        <h2 className="mb-4 font-semibold text-slate-900">What is being checked</h2>
        <ul className="divide-y divide-slate-100">
          <CheckRow look="done" title="Application" text="LIA has it" />
          {applicationDocuments(draft).filter(({required, reviewStatus}) => required || reviewStatus !== "missing").map((document) => {
            const {look, text} = DOCUMENT_LOOKS[documentState(document)];
            return <CheckRow key={document.label} look={look} title={DOCUMENT_TITLES[document.label]} text={document.rejectionReason && look === "fix" ? document.rejectionReason : text} action={look === "fix" ? () => setSending(document) : undefined} />;
          })}
          {needsBank && bank?.kind !== "fix" && <CheckRow look={bank ? "wait" : "done"} title="Bank" text={bank ? "Stripe is checking it" : "Connected"} />}
        </ul>
      </section>
      {needsBank && bank?.kind === "fix" && <BankCard stripe={stripe} onChecked={onChanged} />}
      {sending && (
        <DocumentForm document={sending} onClose={() => setSending(null)} onSent={() => {
          setSending(null);
          showSuccess("Sent. LIA will check it.");
          void onChanged();
        }} />
      )}
    </>
  );
}

function Reason({children}: {children: string}) {
  return (
    <section className={cardClass}>
      <h2 className="font-semibold text-slate-900">LIA’s reason</h2>
      <p className="mt-1 break-words leading-6 text-slate-700">{children}</p>
    </section>
  );
}

/** After the application is sent: being checked, sent back to fix, or suspended. */
export function ApplicationStatus() {
  const router = useRouter();
  const {user} = useAuth();
  const [draft, setDraft] = useState<DriverOnboardingDraft | null>(null);
  const [failed, setFailed] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (fresh = false) => {
    setFailed(false);
    try {
      setDraft(await driverOnboardingService.getDraft(fresh));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    queueMicrotask(() => void load());
    let first = true;
    /* Something changed, such as an approval: load it again. */
    return onSnapshot(doc(db, "driverWorkspaceStatuses", user.uid), () => {
      if (!first) void load(true);
      first = false;
    }, (reason) => console.error("Unable to follow the application:", reason));
  }, [load, user]);

  const approved = draft?.isApproved === true && draft.status === "approved";
  const place = !draft ? null : approved ? "/dashboard" : draft.onboardingCompleted || draft.status === "suspended" ? null : "/onboarding";
  useEffect(() => {
    if (place) router.replace(place);
  }, [place, router]);

  const reopen = async () => {
    setReopening(true);
    setError("");
    try {
      await driverWorkspaceClientService.reopenRejectedApplication();
      router.replace("/onboarding");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "It could not be opened. Please try again.");
      setReopening(false);
    }
  };

  if (!draft && failed) return (
    <StatusPage icon={TriangleAlert} tone="problem" title="We couldn’t open your application" message="It has not changed. Check your internet and try again." actions={
      <button type="button" onClick={() => void load(true)} className={statusPrimaryButton}><RefreshCw aria-hidden="true" className="h-4 w-4" /> Try again</button>
    } />
  );
  if (!draft || place) return <BrandedLoader message="Opening your application" />;

  if (draft.status === "suspended") return (
    <ApplicationFrame title="Your account is on hold" text="You can’t deliver with LIA right now.">
      {draft.suspensionReason && <Reason>{draft.suspensionReason}</Reason>}
      <section className={cardClass}>
        <h2 className="font-semibold text-slate-900">Do you have a question?</h2>
        <p className="mt-1 text-slate-600">Write to <a href="mailto:info@liamarketplace.com" className={`rounded-md font-semibold text-orange-700 underline ${focusRing}`}>info@liamarketplace.com</a>.</p>
      </section>
    </ApplicationFrame>
  );

  if (draft.status === "rejected") return (
    <ApplicationFrame title="A few things to fix" text="LIA couldn’t approve your application yet. Fix it and send it again.">
      {draft.reviewReason && <Reason>{draft.reviewReason}</Reason>}
      <section className={cardClass}>
        <p className="text-slate-600">Your other answers are saved, so you only change what is wrong.</p>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <button type="button" disabled={reopening} onClick={() => void reopen()} className={`mt-4 ${statusPrimaryButton}`}>{reopening ? "Opening…" : <>Fix my application <ArrowRight aria-hidden="true" className="h-4 w-4" /></>}</button>
      </section>
    </ApplicationFrame>
  );

  return (
    <ApplicationFrame title={`Thank you, ${draft.firstName}`} text="LIA is looking at your application. This page opens your account as soon as you’re approved.">
      <Checks draft={draft} onChanged={() => load(true)} />
    </ApplicationFrame>
  );
}
