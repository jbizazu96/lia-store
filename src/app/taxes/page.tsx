import type {Metadata} from "next";
import {MapPin, PackageCheck, ReceiptText, RefreshCw} from "lucide-react";
import {PublicBackLink, PublicCard, PublicPage} from "@/components/public/PublicPage";
import {textLink} from "@/components/public/publicStyles";

export const metadata: Metadata = {
  title: "How Taxes Are Calculated",
  description: "Learn how LIA estimates and finalizes sales tax for delivery and pickup orders.",
  alternates: {canonical: "/taxes"},
  robots: {index: false, follow: false},
  openGraph: {
    title: "How Taxes Are Calculated | LIA Marketplace",
    description: "How estimated and final sales tax work on LIA delivery and pickup orders.",
    url: "/taxes",
    type: "article",
  },
};

const factors = [
  {icon: PackageCheck, title: "What you purchase", text: "Products can have different tax treatment. LIA sends each product’s LIA-managed tax classification to Stripe Tax."},
  {icon: MapPin, title: "Where the order is fulfilled", text: "Delivery estimates use the delivery destination. Pickup estimates use the store location."},
  {icon: ReceiptText, title: "Order charges", text: "Applicable rules may also affect delivery and service fees. Optional tips are identified separately."},
  {icon: RefreshCw, title: "When the calculation occurs", text: "Rates and rules can change. LIA recalculates the complete order securely before payment is submitted."},
];

const heading = "text-2xl font-bold tracking-tight";
const text = "mt-3 leading-7 text-slate-600";

export default function TaxesPage() {
  return (
    <PublicPage title="How taxes are calculated" subtitle="You see an estimate before you pay. Stripe Tax works out the final amount." back={<PublicBackLink href="/">LIA Marketplace</PublicBackLink>}>
      <PublicCard>
        <h2 className={heading}>Estimated tax at checkout</h2>
        <p className={text}>
          The estimate helps you understand the expected order total before entering payment. It is based on current product prices and tax classifications, the selected delivery or pickup method, and the location used for that order.
        </p>

        <h2 className={`${heading} mt-10`}>What affects the amount</h2>
        <dl className="mt-5 grid gap-x-8 gap-y-7 sm:grid-cols-2">
          {factors.map(({icon: Icon, title, text: description}) => (
            <div key={title}>
              <dt className="flex items-center gap-2.5 font-semibold"><Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-orange-700" /> {title}</dt>
              <dd className="mt-1.5 leading-7 text-slate-600">{description}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-10 rounded-2xl bg-orange-50 p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Why the final amount can differ</h2>
          <p className="mt-2 leading-7 text-slate-700">
            The final tax may be higher or lower if an item, quantity, price, fulfillment method, address, fee, or applicable tax rule changes before payment. LIA shows the finalized tax in the paid order record and receipt.
          </p>
        </section>

        <h2 className={`${heading} mt-10`}>Refunds</h2>
        <p className={text}>
          When LIA completes an eligible full or partial refund, the corresponding applicable tax is handled through the refund calculation and recorded with the refund activity.
        </p>
      </PublicCard>
      <p className="mt-6 text-center text-sm text-slate-600">Questions? <a href="mailto:info@liamarketplace.com" className={textLink}>info@liamarketplace.com</a></p>
    </PublicPage>
  );
}
