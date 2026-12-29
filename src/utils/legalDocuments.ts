import {CUSTOMER_TERMS_EFFECTIVE_DATE, CUSTOMER_TERMS_LAST_UPDATED, CUSTOMER_TERMS_VERSION} from "@/config/customerLegal";
import {CUSTOMER_PRIVACY_EFFECTIVE_DATE, CUSTOMER_PRIVACY_LAST_UPDATED, CUSTOMER_PRIVACY_VERSION} from "@/config/privacyLegal";
import {CUSTOMER_REFUND_EFFECTIVE_DATE, CUSTOMER_REFUND_LAST_UPDATED, CUSTOMER_REFUND_VERSION} from "@/config/refundLegal";
import {customerPrivacyIntroduction, customerPrivacySections} from "@/content/legal/customerPrivacy";
import {customerRefundIntroduction, customerRefundSections} from "@/content/legal/customerRefund";
import {customerTermsIntroduction, customerTermsSections} from "@/content/legal/customerTerms";
import type {LegalDocumentInput, LegalDocumentStatus, ManagedLegalDocument} from "@/services/legal/adminLegalDocumentsClientService";

interface LegalPage {
  /** Where people read it on the website. */
  path: string;
  about: string;
  /** Whether LIA can stop customers until they accept a new version. */
  canAskCustomers: boolean;
}

/** The documents that have a page on the website. Others can be kept here, but nobody else sees them. */
const LEGAL_PAGES: Record<string, LegalPage> = {
  customer_terms: {path: "/legal/customer-terms", about: "The rules customers agree to", canAskCustomers: true},
  customer_privacy: {path: "/legal/privacy", about: "How LIA uses personal information", canAskCustomers: true},
  customer_refund_policy: {path: "/legal/refund-policy", about: "How cancellations and refunds work", canAskCustomers: false},
};

export function legalPage(documentKey: string): LegalPage | null {
  return Object.hasOwn(LEGAL_PAGES, documentKey) ? LEGAL_PAGES[documentKey] : null;
}

const plainText = (introduction: readonly string[], sections: ReadonlyArray<{title: string; paragraphs: string[]}>) =>
  [...introduction, ...sections.flatMap((section) => [section.title, ...section.paragraphs])].join("\n\n");

/** The text that comes with LIA. The website shows it when no version is published. */
export const BUILT_IN_DOCUMENTS: LegalDocumentInput[] = [
  {
    documentKey: "customer_terms", title: "Customer Terms of Service", audience: "customer", version: CUSTOMER_TERMS_VERSION,
    content: plainText(customerTermsIntroduction, customerTermsSections), effectiveDate: CUSTOMER_TERMS_EFFECTIVE_DATE, lastUpdated: CUSTOMER_TERMS_LAST_UPDATED,
    changeSummary: "Adds pickup eligibility and verification, fulfillment-selection rules, pickup-specific customer responsibilities, and Stripe Tax estimate and final-calculation disclosures.", requiresAcceptance: true,
  },
  {
    documentKey: "customer_privacy", title: "Privacy Policy", audience: "customer", version: CUSTOMER_PRIVACY_VERSION,
    content: plainText(customerPrivacyIntroduction, customerPrivacySections), effectiveDate: CUSTOMER_PRIVACY_EFFECTIVE_DATE, lastUpdated: CUSTOMER_PRIVACY_LAST_UPDATED,
    changeSummary: "Adds pickup and Stripe Tax data practices, clarifies address-derived location, and discloses Apple and Google sign-in, App Check, reCAPTCHA Enterprise, Crashlytics, notification visibility, and provider responsibilities.", requiresAcceptance: true,
  },
  {
    documentKey: "customer_refund_policy", title: "Refund and Cancellation Policy", audience: "customer", version: CUSTOMER_REFUND_VERSION,
    content: plainText(customerRefundIntroduction, customerRefundSections), effectiveDate: CUSTOMER_REFUND_EFFECTIVE_DATE, lastUpdated: CUSTOMER_REFUND_LAST_UPDATED,
    changeSummary: "Initial managed version aligned with the enforced cancellation and claim workflow", requiresAcceptance: false,
  },
];

type Version = Pick<ManagedLegalDocument, "documentKey" | "version">;

export function missingBuiltIns(documents: Version[]): LegalDocumentInput[] {
  return BUILT_IN_DOCUMENTS.filter((builtIn) => !documents.some(({documentKey, version}) => documentKey === builtIn.documentKey && version === builtIn.version));
}

export const LEGAL_STATUS: Record<LegalDocumentStatus, {label: string; color: string}> = {
  published: {label: "Live", color: "bg-green-100 text-green-800"},
  draft: {label: "Draft", color: "bg-orange-100 text-orange-800"},
  archived: {label: "Old", color: "bg-slate-200 text-slate-800"},
};

export interface LegalDocumentGroup {
  documentKey: string;
  title: string;
  live: ManagedLegalDocument | null;
  drafts: ManagedLegalDocument[];
  old: ManagedLegalDocument[];
}

/** One group per document, with the ones on the website first. Expects the newest change first, as the server sends it. */
export function groupLegalDocuments(documents: ManagedLegalDocument[]): LegalDocumentGroup[] {
  const pages = Object.keys(LEGAL_PAGES);
  const place = (key: string) => pages.includes(key) ? pages.indexOf(key) : pages.length;
  return [...new Set(documents.map(({documentKey}) => documentKey))]
    .map((documentKey) => {
      const versions = documents.filter((document) => document.documentKey === documentKey);
      const live = versions.find(({status}) => status === "published") ?? null;
      return {documentKey, title: (live ?? versions[0]).title, live, drafts: versions.filter(({status}) => status === "draft"), old: versions.filter(({status}) => status === "archived")};
    })
    .sort((first, second) => place(first.documentKey) - place(second.documentKey) || first.title.localeCompare(second.title));
}

const VERSION_NUMBER = /^(.*)-v(\d+)$/;

export function versionLabel(version: string): string {
  const number = VERSION_NUMBER.exec(version)?.[2];
  return number ? `Version ${number}` : version;
}

/** The name for the next version of a document, such as customer-terms-v4. */
export function nextVersion(documentKey: string, documents: Version[]): string {
  const versions = [...BUILT_IN_DOCUMENTS, ...documents].filter((document) => document.documentKey === documentKey).map(({version}) => VERSION_NUMBER.exec(version));
  const name = versions.find((match) => match)?.[1] ?? documentKey.replaceAll("_", "-");
  return `${name}-v${Math.max(0, ...versions.map((match) => Number(match?.[2] ?? 0))) + 1}`;
}

export function documentKeyFrom(title: string): string {
  return title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 60).replace(/^_+|_+$/g, "");
}

/* Dates are saved the way the website shows them, such as "August 28, 2026". */

export function legalDateLabel(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {month: "long", day: "numeric", year: "numeric", timeZone: "UTC"});
}

/** Reads a saved date for a date field. Empty when it isn't a date. */
export function legalDay(saved: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(saved)) return saved;
  const date = new Date(`${saved} 12:00 UTC`);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export function displayLegalDate(saved: string): string {
  const day = legalDay(saved);
  return day ? legalDateLabel(day) : saved;
}

/** Today on this device. */
export function today(now = new Date()): string {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}
