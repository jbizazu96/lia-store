/*
|--------------------------------------------------------------------------
| Driver Workspace Client Service
|--------------------------------------------------------------------------
|
| The driver UI calls Firebase callable Functions only. Functions verify the
| Firebase session and use Admin SDK access for protected driver records.
|
*/

import {httpsCallable} from "@/lib/serverFunctions";
import {
  auth,
  functions,
} from "@/lib/firebase";
import {lastStoreData, loadStoreData} from "@/services/store/storeData";
import type {
  DriverEarnings,
  DriverPayment,
  DriverPaymentTotals,
  DriverProfile,
  DriverWorkspaceSummary,
} from "@/types/driverWorkspace";

export class DriverWorkspaceClientError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "DriverWorkspaceClientError";
  }
}

function statusForFunctionError(code: unknown): number {
  return code === "functions/unauthenticated" ||
    code === "functions/permission-denied"
    ? 403
    : 500;
}

/* Signed out: go to the sign-in page without asking the server. */
async function requireSignIn(): Promise<void> {
  await auth.authStateReady();
  if (!auth.currentUser) throw new DriverWorkspaceClientError("Please sign in.", 401);
}

async function call<T>(
  name: string,
  data?: unknown
): Promise<T> {
  await requireSignIn();

  try {
    const callable = httpsCallable<unknown, T>(
      functions,
      name
    );
    const result = await callable(data);
    return result.data;
  } catch (error) {
    const functionError = error as {
      code?: unknown;
      message?: unknown;
    };

    throw new DriverWorkspaceClientError(
      typeof functionError.message === "string"
        ? functionError.message
        : "The driver request could not be completed.",
      statusForFunctionError(functionError.code)
    );
  }
}

interface DriverWorkspaceEntry {
  hasApplication: boolean;
  onboardingCompleted: boolean;
  onboardingStep: string;
  isApproved: boolean;
  status: "draft" | "pending_review" | "approved" | "rejected" | "suspended";
  reason: string | null;
}

export interface DriverPaymentsPage {
  payments: DriverPayment[];
  totals: DriverPaymentTotals;
  nextCursor: string | null;
}

/* Only after Firebase knows who is signed in, because the memory is per account. */
async function load<T>(key: string, name: string, data?: unknown, fresh = false): Promise<T> {
  await requireSignIn();
  return loadStoreData(key, () => call<T>(name, data), fresh);
}

/** The pages as they were last time, to show while they load again. */
export const lastDriverPage = {
  summary: () => lastStoreData<DriverWorkspaceSummary>("driver-summary"),
  payments: () => lastStoreData<DriverPaymentsPage>("driver-payments"),
  earnings: (weeksBack: number) => lastStoreData<DriverEarnings>(`driver-earnings:${weeksBack}`),
};

export const driverWorkspaceClientService = {
  getEntry: () => load<DriverWorkspaceEntry>("driver-entry", "getDriverWorkspaceEntry"),

  reopenRejectedApplication: () => call<{success: boolean; onboardingStep: string}>(
    "reopenRejectedDriverApplication"
  ),

  /** With `fresh`, never an answer that was asked for earlier. */
  getSummary: (fresh = false) =>
    load<DriverWorkspaceSummary>("driver-summary", "getDriverWorkspaceSummary", undefined, fresh),

  updateProfile: (profile: DriverProfile) => call<DriverWorkspaceSummary>(
    "updateDriverWorkspaceProfile",
    {profile}
  ),

  /** The latest few, for Home. */
  getPayments: () =>
    load<DriverPaymentsPage>("driver-payments", "getDriverWorkspacePayments", {pageSize: 5}),

  getEarnings: (weeksBack = 0) =>
    load<DriverEarnings>(`driver-earnings:${weeksBack}`, "getDriverWorkspaceEarnings", {weeksBack}),

  submitDocumentReplacement: (input: {
    field:
      | "drivers-license-front"
      | "drivers-license-back"
      | "vehicle-insurance"
      | "vehicle-registration";
    expirationDate: string;
    issuingState?: string;
    provider?: string;
  }) => call("submitDriverDocumentReplacement", input),
};
