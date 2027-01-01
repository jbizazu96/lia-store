import {Headphones, RotateCcw, UserRoundX, type LucideIcon} from "lucide-react";
import type {AdminPermission} from "@/types/adminAccess";
import type {AdminRequestType} from "@/types/adminWorkspace";

export interface RequestType {
  type: AdminRequestType;
  /** The filter on the Requests page, and the area in Admin users. */
  name: string;
  /** On a row. */
  short: string;
  icon: LucideIcon;
  permission: AdminPermission;
  /** Its count in the menu's queue. */
  queue: "supportRequests" | "refundClaims" | "pendingDeletionRequests";
}

/** What the Requests page holds. Each kind has its own permission and its own page under /requests. */
export const REQUEST_TYPES: RequestType[] = [
  {type: "support", name: "Support", short: "Support", icon: Headphones, permission: "support", queue: "supportRequests"},
  {type: "refund", name: "Refund claims", short: "Refund", icon: RotateCcw, permission: "refunds", queue: "refundClaims"},
  {type: "deletion", name: "Account deletions", short: "Deletion", icon: UserRoundX, permission: "deletion_requests", queue: "pendingDeletionRequests"},
];
