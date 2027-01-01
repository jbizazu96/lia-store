import {wakeFunction} from "@/lib/serverFunctions";
import {driverOnboardingService} from "@/services/driver/driverOnboardingService";
import {driverWorkspaceClientService as workspace} from "@/services/driver/driverWorkspaceClientService";

/* The same as services/store/storeHeadStart.ts, for the driver site. */

/* Google keeps a function awake for about 15 minutes. */
const AWAKE_MS = 10 * 60_000;

const quietly = (requests: Promise<unknown>[]) => requests.forEach((request) => void request.catch(() => undefined));

/** What signing in needs, one after another. */
export const DRIVER_SIGN_IN = ["getCurrentAccount", "syncEmailVerification", "getDriverWorkspaceEntry"];

/** Asks for the data of the page at this address while the account is still being checked. */
export function startDriverPage(pathname: string): void {
  const [, page, step] = pathname.split("/");
  if (page === "onboarding") {
    quietly([driverOnboardingService.getDraft()]);
    if (step === "stripe") wakeFunction("getDriverStripeAccountStatus", AWAKE_MS);
    return;
  }
  const requests: Promise<unknown>[] = [];
  if (page === "pending-approval") {
    quietly([driverOnboardingService.getDraft()]);
    return;
  }
  if (!page) requests.push(workspace.getEntry());
  requests.push(workspace.getSummary());
  if (page === "dashboard") requests.push(workspace.getPayments());
  if (page === "payments") requests.push(workspace.getEarnings());
  quietly(requests);
}

/* What someone may use next on a page. */
const NEXT_ON_PAGE: Record<string, string[]> = {
  "/settings": ["getDriverStripeAccountStatus", "prepareDriverImageUpload"],
  "/settings/bank": ["getDriverStripeAccountStatus"],
  "/settings/help": ["getAccountSupportConversations"],
  "/settings/details": ["prepareDriverImageUpload"],
  "/documents": ["prepareDriverImageUpload"],
  "/onboarding/agreement": ["getDriverStripeAccountStatus"],
  "/onboarding/stripe": ["getDriverStripeAccountStatus"],
};

/** Runs on every page a driver opens: wakes what they may use next on it. */
export function wakeDriverPage(pathname: string): void {
  NEXT_ON_PAGE[pathname]?.forEach((name) => wakeFunction(name, AWAKE_MS));
}

/** Loads the other main pages in the background, so that they open at once. */
export function loadDriverPages(): void {
  quietly([workspace.getPayments(), workspace.getEarnings()]);
}
