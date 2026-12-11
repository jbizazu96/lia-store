import { redirect } from "next/navigation";

/*
  This page was merged into /store/onboarding/store-information when onboarding went from
  six pages to four. Saved progress and old links land on the new page.
*/
export default function LegacyOnboardingStepPage() {
  redirect("/store/onboarding/store-information");
}
