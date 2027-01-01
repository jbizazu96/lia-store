import {STORE_ORDERS_FIRST_PAGE} from "@/hooks/useStoreOrders";
import {loadStoreProducts, STORE_PRODUCTS_OVERVIEW} from "@/hooks/useStoreProducts";
import {wakeFunction} from "@/lib/serverFunctions";
import {productGalleryService} from "@/services/product/productGalleryService";
import {productService} from "@/services/product/productService";
import {getStoreSales} from "@/services/store/storeSaleClientService";
import {storeWorkspaceClientService as workspace, type StoreWorkspaceEntry} from "@/services/store/storeWorkspaceClientService";

/*
 * LIA's server functions sleep when nobody uses them, and take seconds to wake
 * up. These start them before they are needed: the server still checks every
 * request, and a page that opens uses the same answer.
 */

/* Google keeps a function awake for about 15 minutes. */
const AWAKE_MS = 10 * 60_000;
const WOKEN_AT = "lia:store-woken-at";

const quietly = (requests: Promise<unknown>[]) => requests.forEach((request) => void request.catch(() => undefined));

/** What signing in needs, one after another. */
export const STORE_SIGN_IN = ["getCurrentAccount", "syncEmailVerification", "getStoreWorkspaceEntry", "getStoreWorkspaceDashboard"];

/** Asks for the data of the page at this address while the account is still being checked. */
export function startStorePage(pathname: string): void {
  const [, page, id] = pathname.split("/");
  const requests: Promise<unknown>[] = [workspace.getEntry()];
  if (!page || page === "dashboard") requests.push(workspace.getDashboard());
  if (page === "store-orders") requests.push(id ? workspace.getOrder(id) : workspace.getOrders(STORE_ORDERS_FIRST_PAGE));
  if (page === "products" && !id) requests.push(loadStoreProducts(STORE_PRODUCTS_OVERVIEW));
  if (page === "products" && id && !["add", "options", "category"].includes(id)) {
    requests.push(productService.getOwnedStoreProduct(id), productGalleryService.getAllProductImages(id));
  }
  if (page === "promotions" && !id) requests.push(getStoreSales());
  if (page === "earnings" && !id) requests.push(workspace.getFinancials());
  if (page === "analytics") requests.push(workspace.getAnalytics("week"));
  if (page === "settings") requests.push(workspace.getSettings());
  quietly(requests);
}

/* What someone may do next on a page, when that is in a function of its own. */
const NEXT_ON_PAGE: Record<string, string[]> = {
  "dashboard": ["updateOrderStatus"],
  "store-orders": ["updateOrderStatus", "completeCustomerPickup"],
  "products": ["getOwnedStoreProductImages"],
  "settings": ["getStoreStaffUsers", "getStoreStripeAccountStatus", "getAccountSupportConversations"],
};

/** Runs on every page someone opens. Everything in it happens at most once per 10 minutes. */
export function wakeStorePages(pathname: string, {role, permissions}: StoreWorkspaceEntry["access"]): void {
  const page = pathname.split("/")[1];
  const owner = role === "owner";
  if (owner || page !== "settings") (NEXT_ON_PAGE[page] ?? []).forEach((name) => wakeFunction(name, AWAKE_MS));

  /* The main pages, so that the next one opens at once. */
  try {
    if (Date.now() - Number(window.sessionStorage.getItem(WOKEN_AT)) < AWAKE_MS) return;
    window.sessionStorage.setItem(WOKEN_AT, String(Date.now()));
  } catch { /* Without storage they are only loaded more often. */ }
  quietly([
    ...(owner || permissions.orders ? [workspace.getOrders(STORE_ORDERS_FIRST_PAGE)] : []),
    ...(owner || permissions.products ? [loadStoreProducts(STORE_PRODUCTS_OVERVIEW)] : []),
    ...(owner ? [workspace.getDashboard(), workspace.getSettings(), workspace.getFinancials(), workspace.getAnalytics("week")] : []),
  ]);
}
