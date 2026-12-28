import {LegalDocumentPage} from "@/components/legal/LegalDocumentPage";
import {CUSTOMER_TERMS_EFFECTIVE_DATE, CUSTOMER_TERMS_LAST_UPDATED, CUSTOMER_TERMS_VERSION} from "@/config/customerLegal";
import {customerTermsIntroduction, customerTermsSections} from "@/content/legal/customerTerms";

export const metadata = {
  title: "Customer Terms of Service",
  description: "Terms governing customer use of LIA Marketplace.",
  alternates: {canonical: "/legal/customer-terms"},
};

export default async function CustomerTermsPage({searchParams}: {searchParams: Promise<{embedded?: string}>}) {
  return (
    <LegalDocumentPage
      title="Customer Terms of Service"
      documentKey="customer_terms"
      embedded={(await searchParams).embedded === "1"}
      effectiveDate={CUSTOMER_TERMS_EFFECTIVE_DATE}
      lastUpdated={CUSTOMER_TERMS_LAST_UPDATED}
      version={CUSTOMER_TERMS_VERSION}
      introduction={customerTermsIntroduction}
      sections={customerTermsSections}
    />
  );
}
