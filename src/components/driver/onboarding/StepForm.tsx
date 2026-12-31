"use client";

import {useEffect, useRef, useState, type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {StepActions} from "@/components/store/onboarding/StepActions";
import {DRIVER_ONBOARDING_STEPS, type DriverOnboardingDraft, type DriverOnboardingStep} from "@/types/driverOnboarding";
import {applicationSteps, type StepErrors} from "@/utils/driverApplication";
import {ApplicationFrame} from "./ApplicationFrame";
import {useDriverApplication} from "./DriverApplicationProvider";

interface StepPageProps {
  step: DriverOnboardingStep;
  title: string;
  text: string;
  children: ReactNode;
}

/** The page of one step. The first step has to be done before the others open. */
export function StepPage({step, title, text, children}: StepPageProps) {
  const router = useRouter();
  const {draft} = useDriverApplication();
  const locked = applicationSteps(draft).some((item) => item.step === step && item.state === "locked");
  useEffect(() => {
    if (locked) router.replace("/onboarding");
  }, [locked, router]);

  if (locked) return null;
  return (
    <ApplicationFrame back label={`Step ${DRIVER_ONBOARDING_STEPS.indexOf(step) + 1} of ${DRIVER_ONBOARDING_STEPS.length}`} title={title} text={text}>
      {children}
    </ApplicationFrame>
  );
}

interface StepFormProps extends Omit<StepPageProps, "children"> {
  problems: StepErrors;
  save: () => Promise<DriverOnboardingDraft>;
  saveLabel?: string;
  children: (errors: StepErrors) => ReactNode;
}

/** A step with fields. It saves and goes back to the list. */
export function StepForm({problems, save, saveLabel = "Save", children, ...page}: StepFormProps) {
  const router = useRouter();
  const {saved} = useDriverApplication();
  const fields = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  /* Nothing is marked in red until the driver tries to save. */
  const [attempted, setAttempted] = useState(false);
  const errors = attempted ? problems : {};

  const submit = async () => {
    setMessage(null);
    if (Object.keys(problems).length > 0) {
      setAttempted(true);
      /* Wait for the messages to appear before looking for the first one. */
      window.setTimeout(() => {
        const first = fields.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]');
        first?.scrollIntoView({block: "center"});
        first?.focus({preventScroll: true});
      });
      return;
    }
    setBusy(true);
    try {
      saved(await save());
      router.push("/onboarding");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "It could not be saved. Please try again.");
      setBusy(false);
    }
  };

  return (
    <StepPage {...page}>
      <div ref={fields} className="space-y-4">{children(errors)}</div>
      <StepActions missingCount={Object.keys(errors).length} error={message} busy={busy} busyLabel="Saving…" onNext={() => void submit()}>{saveLabel}</StepActions>
    </StepPage>
  );
}
