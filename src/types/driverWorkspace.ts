/*
|--------------------------------------------------------------------------
| Driver Workspace Types
|--------------------------------------------------------------------------
|
| These are safe display models returned by authenticated driver API routes.
| They intentionally exclude identity documents, addresses, and bank details.
|
*/

export type DriverWorkspaceStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "rejected"
  | "suspended";

export interface DriverDocumentStatus {
  label: string;
  reviewStatus: "pending" | "approved" | "rejected" | "expired" | "missing";
  expirationDate?: string;
  /** Why LIA refused it. */
  rejectionReason?: string;
  /** For a driver's license. */
  issuingState?: string;
  /** For insurance. */
  provider?: string;
}

export interface DriverWorkspaceSummary {
  firstName: string;
  profile: DriverProfile;
  onboardingCompleted: boolean;
  onboardingStep: string;
  status: DriverWorkspaceStatus;
  isApproved: boolean;
  stripe: {
    status: string;
    transfersEnabled: boolean;
    payoutsEnabled: boolean;
    requiresAction: boolean;
  };
  documents: DriverDocumentStatus[];
  lastPayment: DriverPayment | null;
  totals: DriverPaymentTotals;
}

export interface DriverProfile {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  address: {
    street: string;
    apartment: string;
    city: string;
    state: string;
    zip: string;
    formattedAddress: string;
  };
  serviceArea: {
    city: string;
    state: string;
    preferredRadiusMiles: number | null;
    approvedRadiusMiles: number | null;
  };
  vehicle: {
    make: string;
    model: string;
    year: number | null;
    color: string;
    licensePlate: string;
    registrationState: string;
  };
}

export interface DriverPayment {
  id: string;
  orderNumber: string | null;
  storeName: string | null;
  amount: number;
  /** What the amount is made of; null when the order no longer says. */
  deliveryPay: number | null;
  tip: number | null;
  status: "pending" | "paid" | "failed";
  paidAt: string | null;
  createdAt: string | null;
}

export interface DriverPaymentTotals {
  today: number;
  week: number;
  month: number;
  lifetime: number;
  pending: number;
  paid: number;
}

export interface DriverEarningsDay {
  /** Such as "2026-12-31", where the driver works. */
  day: string;
  amount: number;
  deliveries: number;
}

/** Seven days of pay. */
export interface DriverEarnings {
  timeZone: string;
  days: DriverEarningsDay[];
  payments: Array<DriverPayment & {day: string}>;
  /** Not sent yet or didn't go through, from any day. */
  waiting: DriverPayment[];
  totals: DriverPaymentTotals;
}
