import {CheckCircle2, CircleAlert, Clock3, Landmark, LockKeyhole, type LucideIcon} from "lucide-react";
import type {StripeOnboardingStatus} from "@/types/stripeConnect";

interface PayoutStatus {
  icon: LucideIcon;
  tone: string;
  title: string;
  text: string;
}

function payoutStatus(status: StripeOnboardingStatus | undefined, required: boolean): PayoutStatus {
  const ready = "bg-green-100 text-green-700";
  const attention = "bg-amber-100 text-amber-800";
  if (status === "complete") return {icon: CheckCircle2, tone: ready, title: "Your payouts are set up", text: "That was the last step. Send us your application when you’re ready."};
  if (status === "pending_verification") return {icon: Clock3, tone: ready, title: "Stripe is checking your details", text: "You don’t need to wait. You can send your application now."};
  if (!required) return {icon: CheckCircle2, tone: ready, title: "You’re ready to send", text: "Payout details aren’t needed yet. Send us your application when you’re ready."};
  if (status === "action_required" || status === "restricted") return {icon: CircleAlert, tone: attention, title: "Stripe needs more from you", text: "Go back to Stripe to see what is missing or needs correcting."};
  if (status === "in_progress") return {icon: Clock3, tone: attention, title: "You’re not finished with Stripe yet", text: "Pick up where you left off."};
  return {icon: Landmark, tone: "bg-orange-100 text-orange-700", title: "Tell Stripe where to send your money", text: "Stripe will ask for your identity, tax and bank details, then bring you back here."};
}

/** Where the store stands with Stripe. The buttons live in the step's action bar. */
export function PayoutStep({status, required}: {status: StripeOnboardingStatus | undefined; required: boolean}) {
  const {icon: Icon, tone, title, text} = payoutStatus(status, required);
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row" role="status">
        <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${tone}`}><Icon aria-hidden="true" className="h-7 w-7" /></span>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="mt-1 leading-6 text-slate-600">{text}</p>
        </div>
      </div>
      <p className="mt-6 flex gap-3 border-t border-slate-100 pt-5 text-sm leading-6 text-slate-600">
        <LockKeyhole aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
        LIA never sees your bank account details. Stripe, our payment partner, collects and protects them.
      </p>
    </section>
  );
}
