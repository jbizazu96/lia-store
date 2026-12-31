"use client";

import Link from "next/link";
import {useRouter} from "next/navigation";
import {BellRing, Car, ChevronRight, CircleHelp, FileCheck2, KeyRound, Landmark, LogOut, MapPin, UserRound, type LucideIcon} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {accountLogoutService} from "@/services/auth/customerLogoutService";
import type {DriverWorkspaceSummary} from "@/types/driverWorkspace";
import {bankTodo, driverTodos, type DriverTodo} from "@/utils/driverTodos";

interface Row {
  href: string;
  icon: LucideIcon;
  title: string;
  text: string;
  tone?: DriverTodo["kind"];
}

const TONES: Record<DriverTodo["kind"], string> = {fix: "font-medium text-red-700", soon: "font-medium text-amber-800", wait: "text-slate-600"};

function rowsFor(summary: DriverWorkspaceSummary): Row[][] {
  const {profile, stripe} = summary;
  const documents = driverTodos(summary).filter(({href}) => href === "/documents");
  const bank = bankTodo(stripe);
  const {address, vehicle} = profile;
  return [
    [
      {
        href: "/documents", icon: FileCheck2, title: "Documents", tone: documents[0]?.kind,
        text: documents[0] ? `${documents[0].title}${documents.length > 1 ? `, and ${documents.length - 1} more` : ""}` : "All approved",
      },
      {href: "/settings/bank", icon: Landmark, title: "Bank", tone: bank?.kind, text: bank?.title ?? "Connected"},
    ],
    [
      {href: "/settings/details", icon: UserRound, title: "Your details", text: "Name, phone and photo"},
      {href: "/settings/address", icon: MapPin, title: "Address and area", text: [address.city, address.state].filter(Boolean).join(", ") || "Not added yet"},
      {href: "/settings/car", icon: Car, title: "Car", text: [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ") || "Not added yet"},
    ],
    [
      {href: "/settings/notifications", icon: BellRing, title: "Alerts on this device", text: "Turn them on or test them"},
      {href: "/settings/password", icon: KeyRound, title: "Password", text: "Change how you sign in"},
      {href: "/settings/help", icon: CircleHelp, title: "Help", text: "Answers, or write to LIA"},
    ],
  ];
}

/** The first page of Account: who is signed in, and a small page for each thing. */
export function AccountMenu({summary}: {summary: DriverWorkspaceSummary}) {
  const router = useRouter();
  const {firstName, lastName, email} = summary.profile;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Account</h1>
      <div className="mt-5 flex items-center gap-4">
        <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-orange-100 text-lg font-bold text-orange-700">{`${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()}</span>
        <div className="min-w-0">
          <p className="break-words text-lg font-semibold text-slate-900">{[firstName, lastName].filter(Boolean).join(" ")}</p>
          <p className="break-words text-sm text-slate-600">{email}</p>
        </div>
      </div>

      <nav aria-label="Account" className="mt-5 space-y-4">
        {rowsFor(summary).map((rows) => (
          <ul key={rows[0].href} className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            {rows.map(({href, icon: Icon, title, text, tone}) => (
              <li key={href}>
                <Link href={href} className="flex items-center gap-4 p-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-slate-900">{title}</span>
                    <span className={`mt-0.5 block break-words text-sm ${tone ? TONES[tone] : "text-slate-600"}`}>{text}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </nav>

      {/* On a computer it is in the side menu. */}
      <button type="button" onClick={() => void accountLogoutService.logout().then(() => router.replace("/login"))} className={`mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white font-semibold text-slate-900 hover:bg-slate-50 md:hidden ${focusRing}`}>
        <LogOut aria-hidden="true" className="h-5 w-5" /> Log out
      </button>
      <p className="mt-6 text-center"><Link href="/settings/close" className={`rounded-md text-sm font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900 ${focusRing}`}>Delete your account</Link></p>
    </div>
  );
}
