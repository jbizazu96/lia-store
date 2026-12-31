"use client";

import {useEffect, useState} from "react";
import Link from "next/link";
import {ArrowRight, Car, Check, ChevronRight, CircleAlert, Clock3, FileCheck2, FileSignature, Landmark, LoaderCircle, LockKeyhole, MapPin, Send, UserRound, type LucideIcon} from "lucide-react";
import {useRouter} from "next/navigation";
import {focusRing} from "@/components/store/StoreFormFields";
import {driverOnboardingService} from "@/services/driver/driverOnboardingService";
import type {DriverOnboardingDraft, DriverOnboardingStep} from "@/types/driverOnboarding";
import {applicationDocuments, applicationPolicy, applicationSteps, type ApplicationStep, type ApplicationStepState} from "@/utils/driverApplication";
import {documentName} from "@/utils/driverTodos";
import {ApplicationFrame} from "./ApplicationFrame";
import {useDriverApplication} from "./DriverApplicationProvider";

const STEPS: Record<DriverOnboardingStep, {title: string; icon: LucideIcon}> = {
  "personal-information": {title: "About you", icon: UserRound},
  "address-service-area": {title: "Where you live and deliver", icon: MapPin},
  "vehicle-information": {title: "What you drive", icon: Car},
  documents: {title: "Your documents", icon: FileCheck2},
  agreement: {title: "Your agreement with LIA", icon: FileSignature},
  stripe: {title: "Your bank", icon: Landmark},
};

const VEHICLES: Record<string, string> = {car: "Car", motorcycle: "Motorcycle", scooter: "Scooter"};
const PHOTO_CHECK_MS = 4_000;
const PHOTO_CHECKS = 10;

/** "driver’s license, insurance and registration", or fewer when LIA asks for fewer. */
function neededDocuments(draft: DriverOnboardingDraft): string {
  const names = applicationDocuments(draft).filter(({required}) => required).map(({label}) => documentName(label));
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] ?? "";
}

/** One line under a step: what is saved, or what it will ask. */
function noteFor({step, state}: ApplicationStep, draft: DriverOnboardingDraft): string {
  const done = state === "done";
  const {address, vehicle} = draft;
  switch (step) {
    case "personal-information": return done ? `${draft.firstName} ${draft.lastName}` : "Your name, phone and date of birth";
    case "address-service-area": return done ? `${address.city}, ${address.state} · up to ${draft.serviceArea.preferredRadiusMiles} miles` : "Your home address and how far you’ll go";
    case "vehicle-information": return done ? `${VEHICLES[draft.deliveryMethod]} · ${vehicle.year} ${vehicle.make} ${vehicle.model}` : "Car, motorcycle or scooter";
    case "documents":
      if (state === "fix") return "LIA needs a new photo.";
      if (state === "preparing") return "We’re saving your photos. This can take a minute.";
      return done ? "Photos added" : `Photos of your ${neededDocuments(draft) || "documents"}`;
    case "agreement": return done ? "Accepted" : "How you and LIA work together";
    case "stripe":
      if (done) return draft.stripeAccountStatus === "pending_verification" ? "Stripe is checking your details" : draft.stripeAccountStatus === "complete" ? "Connected" : "Not needed yet";
      return draft.stripeAccountId ? "You’re not finished with Stripe yet" : "So that LIA can pay you";
  }
}

const LOOKS: Record<ApplicationStepState, {icon?: LucideIcon; color: string; label?: string}> = {
  done: {icon: Check, color: "bg-green-100 text-green-700", label: "Done"},
  fix: {icon: CircleAlert, color: "bg-red-50 text-red-700", label: "Fix"},
  preparing: {icon: Clock3, color: "bg-amber-50 text-amber-800", label: "Saving"},
  open: {color: "bg-slate-100 text-slate-600"},
  locked: {color: "bg-slate-100 text-slate-500"},
};

function StepRow({item, next, draft}: {item: ApplicationStep; next: boolean; draft: DriverOnboardingDraft}) {
  const {step, state} = item;
  const {title, icon} = STEPS[step];
  const look = LOOKS[state];
  const Icon = look.icon ?? icon;
  const text = (
    <>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${next && state !== "fix" ? "bg-orange-600 text-white" : look.color}`}><Icon aria-hidden="true" strokeWidth={state === "done" ? 3 : 2} className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className={`block font-semibold ${state === "locked" ? "text-slate-600" : "text-slate-900"}`}>{title}</span>
        <span className="mt-0.5 block break-words text-sm text-slate-600">{noteFor(item, draft)}</span>
      </span>
    </>
  );

  if (state === "locked") return <li className="flex items-center gap-4 p-4 sm:px-6">{text}<LockKeyhole role="img" aria-label="Opens after the first step" className="h-4 w-4 shrink-0 text-slate-400" /></li>;
  if (next) return (
    <li aria-current="step" className="bg-orange-50/70 p-4 sm:px-6">
      <div className="flex items-center gap-4">{text}<span className="shrink-0 text-sm font-semibold text-orange-800">{state === "fix" ? "Fix" : "Next"}</span></div>
      <Link href={`/onboarding/${step}`} className={`mt-4 flex h-12 items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 font-semibold text-white transition-colors hover:bg-orange-700 sm:ml-[3.75rem] sm:inline-flex ${focusRing}`}>
        {state === "fix" ? "Fix it" : step === "personal-information" ? "Start" : "Continue"} <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    </li>
  );
  return (
    <li>
      <Link href={`/onboarding/${step}`} className="flex items-center gap-4 p-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-6">
        {text}
        {look.label && <span className={`shrink-0 text-sm font-medium ${state === "done" ? "text-green-700" : "text-slate-600"}`}>{look.label}</span>}
        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400" />
      </Link>
    </li>
  );
}

function ReadyList({draft}: {draft: DriverOnboardingDraft}) {
  const documents = neededDocuments(draft);
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <h2 className="font-semibold text-slate-900">Have these with you</h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-600 marker:text-orange-500">
        {documents && <li>Your {documents}</li>}
        <li>Your car’s make, model, year and plate</li>
        {applicationPolicy(draft).requireStripeAccount && <li>Your bank details, which you’ll give to Stripe</li>}
      </ul>
    </section>
  );
}

/** The application: six steps in one list, and the button that sends it. */
export function ApplicationChecklist() {
  const router = useRouter();
  const {draft, refresh} = useDriverApplication();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [checks, setChecks] = useState(0);

  const steps = applicationSteps(draft).map((item): ApplicationStep =>
    /* The photos should have been ready by now: let the driver send them again. */
    item.state === "preparing" && checks >= PHOTO_CHECKS ? {...item, state: "fix"} : item);
  const done = steps.filter(({state}) => state === "done").length;
  const next = steps.find(({state}) => state === "fix") ?? steps.find(({state}) => state === "open");
  const preparing = steps.some(({state}) => state === "preparing");
  const ready = done === steps.length;

  useEffect(() => {
    if (!preparing) return;
    const timer = window.setTimeout(() => void refresh().catch(() => undefined).finally(() => setChecks((count) => count + 1)), PHOTO_CHECK_MS);
    return () => window.clearTimeout(timer);
  }, [checks, preparing, refresh]);

  const send = async () => {
    setSending(true);
    setError("");
    try {
      await driverOnboardingService.complete();
      router.replace("/pending-approval");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "It could not be sent. Please try again.");
      setSending(false);
    }
  };

  const title = ready ? "Ready to send" : draft.reviewReason ? "A few things to fix" : done === 0 ? "Drive with LIA" : `Welcome back, ${draft.firstName}`;
  const text = ready
    ? "Everything is filled in. Send it, and LIA will look at it."
    : done === 0 ? "Six short steps. You can stop and come back any time." : `${done} of ${steps.length} steps done. Your answers are saved.`;

  return (
    <ApplicationFrame title={title} text={text}>
      {draft.reviewReason && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <h2 className="font-semibold text-slate-900">What LIA asked you to change</h2>
          <p className="mt-1 break-words leading-6 text-slate-700">{draft.reviewReason}</p>
          <p className="mt-3 text-sm text-slate-600">Open the step it is about, change it, then send your application again.</p>
        </section>
      )}
      <section aria-label="Steps" className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
        <ol className="divide-y divide-slate-100">
          {steps.map((item) => <StepRow key={item.step} item={item} next={item === next} draft={draft} />)}
        </ol>
        {ready && (
          <div className="border-t border-slate-100 p-4 sm:p-6">
            {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            <button type="button" disabled={sending} onClick={() => void send()} className={`flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 text-lg font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
              {sending ? <><LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin motion-reduce:animate-none" /> Sending…</> : <>Send to LIA <Send aria-hidden="true" className="h-5 w-5" /></>}
            </button>
          </div>
        )}
      </section>
      {done === 0 && <ReadyList draft={draft} />}
    </ApplicationFrame>
  );
}
