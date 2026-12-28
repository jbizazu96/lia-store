import {LegalDocumentPage} from "@/components/legal/LegalDocumentPage";
import {CUSTOMER_PRIVACY_EFFECTIVE_DATE, CUSTOMER_PRIVACY_LAST_UPDATED, CUSTOMER_PRIVACY_VERSION} from "@/config/privacyLegal";
import {customerPrivacyIntroduction, customerPrivacySections} from "@/content/legal/customerPrivacy";

export const metadata = {
  title: "Privacy Policy",
  description: "How LIA collects, uses, shares, retains, and protects personal information.",
  alternates: {canonical: "/legal/privacy"},
};

export default async function PrivacyPolicyPage({searchParams}: {searchParams: Promise<{embedded?: string}>}) {
  return (
    <LegalDocumentPage
      title="Privacy Policy"
      documentKey="customer_privacy"
      embedded={(await searchParams).embedded === "1"}
      effectiveDate={CUSTOMER_PRIVACY_EFFECTIVE_DATE}
      lastUpdated={CUSTOMER_PRIVACY_LAST_UPDATED}
      version={CUSTOMER_PRIVACY_VERSION}
      introduction={customerPrivacyIntroduction}
      sections={customerPrivacySections}
    />
  );
}
