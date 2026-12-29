import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import type {ManagedAdminUser} from "@/types/adminAccess";
import {memberName} from "@/utils/adminTeam";

export const TEAM_HREF = "/admin/users";

export function TeamAvatar({member}: {member: ManagedAdminUser}) {
  return (
    <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-semibold ${member.isActive ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-500"}`}>
      {memberName(member).charAt(0).toUpperCase()}
    </span>
  );
}

/** Staff who can sign in need no badge in the list, only on their own page. */
export function TeamBadge({member, large = false}: {member: ManagedAdminUser; large?: boolean}) {
  const [label, color] = member.role === "master_admin"
    ? ["Master admin", "bg-orange-100 text-orange-800"]
    : member.isActive ? ["Active", "bg-green-100 text-green-800"] : ["Turned off", "bg-slate-200 text-slate-700"];
  return <span className={`shrink-0 rounded-full font-medium ${large ? "px-3 py-1 text-sm" : "px-2.5 py-0.5 text-xs"} ${color}`}>{label}</span>;
}

export function TeamBackLink() {
  return (
    <Link href={TEAM_HREF} className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
      <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All admin users
    </Link>
  );
}

export function TeamLoadError({message, onRetry}: {message: string; onRetry: () => void}) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-medium text-red-800">{message}</p>
      <button type="button" onClick={onRetry} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
    </div>
  );
}
