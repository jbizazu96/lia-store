/*
|--------------------------------------------------------------------------
| Store Dashboard Wording
|--------------------------------------------------------------------------
|
| Words the business dashboard shows, per store kind. Grocery values are
| the dashboard's original text, so grocery stores see no change.
| Restaurants see menu words instead of product and stock words.
|
| Display only. Field names, routes, and saved data stay the same for both
| kinds.
|
*/

import {resolveStoreKind, type StoreKind} from "@/config/storeKinds";

export interface StoreWording {
  kind: StoreKind;
  /* Grocery counts stock; restaurants answer yes/no (see restaurantStock). */
  countsStock: boolean;
  /* SKU and size are packaged-goods fields; restaurants don't see them. */
  showsSku: boolean;
  showsSize: boolean;
  /* The listing switch: grocery "Available", restaurant "Show on menu". */
  listedLabel: string;
  /* "store" / "restaurant" in sentences, and capitalized for titles. */
  business: string;
  Business: string;
  /* Navigation and page title: "Products" / "Menu". */
  catalog: string;
  /* One item: "product" / "menu item". */
  item: string;
  Item: string;
  ItemTitle: string;
  /* Several items: "products" / "menu items". */
  items: string;
  Items: string;
  ItemsTitle: string;
  inStock: string;
  lowStock: string;
  outOfStock: string;
  stockQuantity: string;
  totalStock: string;
  inventoryValue: string;
  stockLowFirst: string;
  stockHighFirst: string;
  inventory: string;
  inventoryAlerts: string;
  merchandise: string;
  merchandiseSales: string;
  merchandiseSubtotal: string;
  stockNotificationsLabel: string;
  stockNotificationsDescription: string;
  namePlaceholder: string;
  descriptionPlaceholder: string;
  skuPlaceholder: string;
  sizeValue: string;
  sizeUnit: string;
  /* Brand is a packaged-goods field; restaurants don't see it. */
  showsBrand: boolean;
  frontImageTitle: string;
  backImageTitle: string;
  backImageDescription: string;
  frontImageAlt: string;
  uploadFrontImage: string;
  frontImageRequired: string;
  backImageInvalid: string;
  archiveMessage: string;
  backImageAlt: string;
}

const WORDING: Record<StoreKind, StoreWording> = {
  grocery: {
    kind: "grocery",
    countsStock: true,
    showsSku: true,
    showsSize: true,
    listedLabel: "Available",
    business: "store",
    Business: "Store",
    catalog: "Products",
    item: "product",
    Item: "Product",
    ItemTitle: "Product",
    items: "products",
    Items: "Products",
    ItemsTitle: "Products",
    inStock: "In Stock",
    lowStock: "Low Stock",
    outOfStock: "Out of Stock",
    stockQuantity: "Stock Quantity",
    totalStock: "Total Stock",
    inventoryValue: "Retail Inventory Value",
    stockLowFirst: "Stock: Low first",
    stockHighFirst: "Stock: High first",
    inventory: "inventory",
    inventoryAlerts: "inventory alerts",
    merchandise: "merchandise",
    merchandiseSales: "merchandise sales",
    merchandiseSubtotal: "Merchandise subtotal",
    stockNotificationsLabel: "Product Stock Notifications",
    stockNotificationsDescription: "Low-stock and out-of-stock product alerts",
    namePlaceholder: "e.g., Jollof Rice Mix",
    descriptionPlaceholder: "Describe the product...",
    skuPlaceholder: "e.g., MAG-JOL-001",
    sizeValue: "Size Value",
    sizeUnit: "Size Unit",
    showsBrand: true,
    frontImageTitle: "Front Image",
    backImageTitle: "Back Image",
    backImageDescription: "Nutrition facts, ingredients, or rear label.",
    frontImageAlt: "Front view of product",
    uploadFrontImage: "Please upload the front product image.",
    frontImageRequired: "A front product image is required.",
    backImageInvalid: "Please choose a valid back product image or remove it.",
    archiveMessage: "This product will be removed from the active catalog while its order and inventory history are preserved.",
    backImageAlt: "Back label of product",
  },
  restaurant: {
    kind: "restaurant",
    countsStock: false,
    showsSku: false,
    showsSize: false,
    listedLabel: "Show on menu",
    business: "restaurant",
    Business: "Restaurant",
    catalog: "Menu",
    item: "menu item",
    Item: "Menu item",
    ItemTitle: "Menu Item",
    items: "menu items",
    Items: "Menu items",
    ItemsTitle: "Menu Items",
    inStock: "Available",
    lowStock: "Running Low",
    outOfStock: "Sold Out",
    stockQuantity: "Available to order",
    totalStock: "Portions Available",
    inventoryValue: "Value of Available Portions",
    stockLowFirst: "Portions: Low first",
    stockHighFirst: "Portions: High first",
    inventory: "menu",
    inventoryAlerts: "sold-out alerts",
    merchandise: "food sales",
    merchandiseSales: "food sales",
    merchandiseSubtotal: "Food subtotal",
    stockNotificationsLabel: "Sold-Out Notifications",
    stockNotificationsDescription: "Alerts when a menu item is running low or sold out",
    namePlaceholder: "e.g., Jollof Rice with Chicken",
    descriptionPlaceholder: "Describe the dish, its main ingredients, and the portion...",
    skuPlaceholder: "e.g., JOL-CHK-01",
    sizeValue: "Portion Size",
    sizeUnit: "Portion Unit",
    showsBrand: false,
    frontImageTitle: "Main Photo",
    backImageTitle: "Second Photo",
    backImageDescription: "Another angle, a close-up, or the ingredients.",
    frontImageAlt: "Photo of menu item",
    uploadFrontImage: "Please upload a photo of the menu item.",
    frontImageRequired: "A photo of the menu item is required.",
    backImageInvalid: "Please choose a valid second photo or remove it.",
    archiveMessage: "This menu item will be removed from your menu while its order history is preserved.",
    backImageAlt: "Second photo of menu item",
  },
};

export function storeWordingFor(kind: unknown): StoreWording {
  return WORDING[resolveStoreKind(kind)];
}
