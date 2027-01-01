import {reviewStatusFrom} from "@/config/applicationStatus";
import {isStoreKind} from "@/config/storeKinds";
import {wakeFunction} from "@/lib/serverFunctions";
import {requiredAdminPermission} from "@/services/admin/adminAccessRoutes";
import {adminNotificationClientService as notifications} from "@/services/admin/adminNotificationClientService";
import {adminWorkspaceClientService as workspace} from "@/services/admin/adminWorkspaceClientService";
import type {AdminPermission} from "@/types/adminAccess";
import {deletionStatusFrom} from "@/utils/accountDeletions";

/* The same as services/store/storeHeadStart.ts, for the admin site. */

/* Google keeps a function awake for about 15 minutes. */
const AWAKE_MS = 10 * 60_000;

/** What signing in needs, one after another. */
export const ADMIN_SIGN_IN = ["getCurrentAccount", "syncEmailVerification", "getAdminWorkspaceEntry", "getAdminNotifications"];

/* One callable from each function a page uses. */
const USED_BY: Record<string, string[]> = {
  "/": ["getAdminPlatformReport"],
  "/orders": ["getAdminOrders"],
  "/support": ["getAdminAccountSupportRequests"],
  "/operations": ["getAdminOperationsOverview"],
  "/store-applications": ["getAdminStoreApplications", "getAdminStoreContracts", "getAdminDeliveryZones"],
  "/driver-applications": ["getAdminDriverApplications", "getAdminDeliveryZones"],
  "/customers": ["getAdminCustomers", "getAdminDeliveryZones"],
  "/delivery-zones": ["getAdminDeliveryZones"],
  "/product-categories": ["getAdminProductCategories"],
  "/promotions": ["getAdminHomePromotions"],
  "/finance": ["getAdminFinanceOverview"],
  "/lia-finance": ["getAdminLiaFinanceReport"],
  "/refund-claims": ["getAdminRefundClaims"],
  "/reports": ["getAdminPlatformReport", "getAdminDeliveryZones"],
  "/deletion-requests": ["getAdminAccountDeletionRequests"],
  "/legal-documents": ["getAdminLegalDocuments"],
  "/users": ["getAdminUsers"],
  "/settings": ["getAdminMarketplacePricingPolicy"],
};

const wake = (page: string) => USED_BY[page]?.forEach((name) => wakeFunction(name, AWAKE_MS));

/**
 * Asks for what the page at this address shows while the account is still being
 * checked. Only what that page asks for anyway: the server checks each request.
 */
export function startAdminPage(pathname: string): void {
  const [, page, id] = pathname.split("/");
  const params = new URLSearchParams(window.location.search);
  const requests: Promise<unknown>[] = [workspace.getEntry(), notifications.countUnread()];
  if (!page) requests.push(workspace.getOverview(), workspace.getHome());
  if (page === "store-applications") {
    const kind = params.get("kind") ?? "";
    requests.push(...(id
      ? [workspace.getStoreApplication(id)]
      : [workspace.getStoreApplications(reviewStatusFrom(params.get("status")) ?? undefined, undefined, isStoreKind(kind) ? kind : undefined)]));
  }
  if (page === "driver-applications") {
    requests.push(id ? workspace.getDriverApplication(id) : workspace.getDriverApplications(reviewStatusFrom(params.get("status")) ?? undefined));
  }
  if (page === "deletion-requests") {
    requests.push(id ? workspace.getAccountDeletionRequest(id) : workspace.getAccountDeletionRequests(deletionStatusFrom(params.get("status")) ?? undefined));
  }
  if (page === "orders" && id) requests.push(workspace.getOrder(id));
  if (page === "customers" && id) requests.push(workspace.getCustomer(id));
  if (page === "finance") requests.push(workspace.getFinanceProblems());
  if (page === "operations") requests.push(workspace.getOperationsOverview());
  if (page === "delivery-zones" && !id) requests.push(workspace.getDeliveryZones());
  requests.forEach((request) => void request.catch(() => undefined));
  /* The other pages only find their functions awake. */
  wake(`/${page}`);
}

/**
 * Wakes the functions of every page this administrator may open. Nothing is
 * read from the database, and each function is woken at most once per 10 minutes.
 */
export function wakeAdminPages({can, isMaster}: {can: (permission: AdminPermission) => boolean; isMaster: boolean}): void {
  Object.keys(USED_BY).forEach((page) => {
    const permission = requiredAdminPermission(page);
    if (permission === null || (permission === "master" ? isMaster : can(permission))) wake(page);
  });
}
