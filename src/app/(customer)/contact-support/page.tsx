"use client";

import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {CustomerBottomNavigation} from "@/components/customer/navigation/CustomerBottomNavigation";
import {SupportChat} from "@/components/support/SupportChat";

export default function ContactSupportPage() {
  return (
    <main className="min-h-screen bg-white pb-32">
      <header className="sticky top-0 z-20 bg-white/95 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Link href="/help?from=customer" aria-label="Back to Help Center" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-800 hover:bg-gray-100"><ArrowLeft aria-hidden="true" className="h-5 w-5" /></Link>
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900">Contact LIA Support</h1>
        </div>
      </header>
      <div className="mx-auto max-w-2xl px-4 pt-2"><SupportChat /></div>
      <CustomerBottomNavigation />
    </main>
  );
}
