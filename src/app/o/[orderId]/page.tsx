import type {Metadata} from "next";
import {headers} from "next/headers";
import {ArrowRight, Download} from "lucide-react";
import {AuthPage} from "@/components/auth/AuthPage";
import {focusRing} from "@/components/store/StoreFormFields";
import {appDownloads} from "@/config/customerApp";

export const metadata: Metadata = {
  title: "Your order | LIA",
  robots: {index: false, follow: false},
};

const button = `flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-center font-semibold transition-colors ${focusRing}`;
const main = `${button} bg-orange-700 text-white hover:bg-orange-800`;
const second = `${button} border border-slate-200 text-slate-900 hover:bg-slate-50`;

/**
 * The QR code on an order's ticket opens this. Anyone may find a ticket, so
 * this page says nothing about the order; the order's own page asks to sign in.
 */
export default async function ScannedOrderPage({params}: {params: Promise<{orderId: string}>}) {
  const {orderId} = await params;
  const downloads = appDownloads((await headers()).get("user-agent") ?? "");

  return (
    <AuthPage title="Your LIA order" subtitle="Thank you for your order!" tagline="See its status, get help or order again.">
      <p className="text-lg font-semibold text-slate-900">See your order in LIA</p>
      <p className="mt-1 text-slate-600">See its status, get help or order again. Sign in with the account you ordered with.</p>
      <div className="mt-6 space-y-3">
        {downloads.map(({label, href}) => (
          <a key={href} href={href} className={main}><Download aria-hidden="true" className="h-5 w-5" /> {label}</a>
        ))}
        <a href={`/orders/${orderId}`} className={downloads.length ? second : main}>
          {downloads.length ? "See it on the website" : "See my order"} <ArrowRight aria-hidden="true" className="h-5 w-5" />
        </a>
      </div>
    </AuthPage>
  );
}
