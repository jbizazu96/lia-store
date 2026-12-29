import {deletionStatus} from "@/utils/accountDeletions";

export function DeletionStatusBadge({status, large = false}: {status: string; large?: boolean}) {
  const {label, color} = deletionStatus(status);
  return <span className={`shrink-0 rounded-full font-medium ${large ? "px-3 py-1 text-sm" : "px-2.5 py-0.5 text-xs"} ${color}`}>{label}</span>;
}
