import {workspaceLink} from "@/config/sites";
import {requiredAdminPermission} from "@/services/admin/adminAccessRoutes";
import {toSafeLiaPath} from "@/services/notification/notificationDeepLink";
import type {AdminPermission} from "@/types/adminAccess";
import type {AdminNotification} from "@/types/adminNotification";

/** Notifications saved without a link still say what they are about. */
const SUBJECT_PATHS: Record<string, (id: string) => string> = {
  customer: (id) => `/customers?customerId=${id}`,
  order: (id) => `/orders/${id}`,
  "payment-transfer": () => "/operations",
};

/** Where a notification leads, or null when there is no page for it or this administrator can't open it. */
export function adminNotificationPath(
  {deepLink, subject}: Pick<AdminNotification, "deepLink" | "subject">,
  access: {isMaster: boolean; can: (permission: AdminPermission) => boolean},
): string | null {
  /* Saved links start with /admin, from when the admin was part of the website. */
  const saved = toSafeLiaPath(deepLink);
  const link = saved ? workspaceLink(saved) : null;
  if (saved && link?.site !== "admin") return null;
  const path = link?.path ??
    (subject.type && subject.id ? SUBJECT_PATHS[subject.type]?.(encodeURIComponent(subject.id)) : undefined);
  if (!path) return null;
  const permission = requiredAdminPermission(path.split(/[?#]/)[0]);
  const allowed = permission === null || (permission === "master" ? access.isMaster : access.can(permission));
  return allowed ? path : null;
}
