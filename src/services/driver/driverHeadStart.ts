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
    if (step === "agreement" || step === "stripe") wakeFunction("getDriverStripeAccountStatus", AWAKE_MS);
    return;
  }
  const requests: Promise<unknown>[] = [];
  if (!page || page === "pending-approval") requests.push(workspace.getEntry());
  if (page !== "pending-approval") requests.push(workspace.getSummary());
  if (page === "dashboard") requests.push(workspace.getPayments());
  if (page === "payments") requests.push(workspace.getEarnings());
  quietly(requests);
}

/** Runs on every page a driver opens: wakes what they may use next on it. */
export function wakeDriverPage(pathname: string): void {
  if (pathname !== "/settings") return;
  /* The payout account, and the photo and document uploads. */
  ["getDriverStripeAccountStatus", "prepareDriverImageUpload"].forEach((name) => wakeFunction(name, AWAKE_MS));
}

/** Loads the other main pages in the background, so that they open at once. */
export function loadDriverPages(): void {
  quietly([workspace.getPayments(), workspace.getEarnings()]);
}
