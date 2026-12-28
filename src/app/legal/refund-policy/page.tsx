import {LegalDocumentPage} from "@/components/legal/LegalDocumentPage";
import {CUSTOMER_REFUND_EFFECTIVE_DATE, CUSTOMER_REFUND_LAST_UPDATED, CUSTOMER_REFUND_VERSION} from "@/config/refundLegal";
import {customerRefundIntroduction, customerRefundSections} from "@/content/legal/customerRefund";

export const metadata = {
  title: "Refund and Cancellation Policy",
  description: "How LIA handles order cancellations, claims, evidence, and refunds.",
  alternates: {canonical: "/legal/refund-policy"},
};

export default async function RefundPolicyPage({searchParams}: {searchParams: Promise<{embedded?: string}>}) {
  return (
    <LegalDocumentPage
      title="Refund and Cancellation Policy"
      documentKey="customer_refund_policy"
      embedded={(await searchParams).embedded === "1"}
      effectiveDate={CUSTOMER_REFUND_EFFECTIVE_DATE}
      lastUpdated={CUSTOMER_REFUND_LAST_UPDATED}
      version={CUSTOMER_REFUND_VERSION}
      introduction={customerRefundIntroduction}
      sections={customerRefundSections}
    />
  );
}
