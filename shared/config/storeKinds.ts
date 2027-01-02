/*
|--------------------------------------------------------------------------
| Store Kinds
|--------------------------------------------------------------------------
|
| A store kind describes what a business sells and therefore how LIA
| presents its onboarding, dashboard, and catalog. Pages and Functions read
| these settings instead of checking "is this a restaurant?" in many places,
| so a future kind is one new entry here.
|
| KEEP IN SYNC: functions/src/common/storeKinds.ts holds the same values for
| Cloud Functions. tests/unit/storeKinds.test.ts fails if the two differ.
|
| The browser only uses this file for display. The server always decides and
| verifies a store's kind.
|
*/

export const STORE_KINDS = ["grocery", "restaurant"] as const;

export type StoreKind = typeof STORE_KINDS[number];

/* Stores created before kinds existed are grocery stores. */
export const DEFAULT_STORE_KIND: StoreKind = "grocery";

export const MIN_PREP_TIME_MINUTES = 5;
export const MAX_PREP_TIME_MINUTES = 120;

export interface StoreKindOption {
  value: string;
  label: string;
}

export interface StoreKindConfig {
  kind: StoreKind;
  /* Sign-up and admin label. */
  label: string;
  shortLabel: string;
  signupDescription: string;
  /* Word used in sentences: "store" or "restaurant". */
  businessNoun: string;
  catalogLabel: string;
  itemLabel: string;
  itemLabelPlural: string;
  tracksInventoryByDefault: boolean;
  lowStockAlerts: boolean;
  usesPrepTime: boolean;
  defaultPrepTimeMinutes: number | null;
  requiresFoodPermit: boolean;
  businessTypes: StoreKindOption[];
  cuisineTypes: StoreKindOption[];
}

export const STORE_KIND_CONFIG: Record<StoreKind, StoreKindConfig> = {
  grocery: {
    kind: "grocery",
    label: "Grocery or specialty store",
    shortLabel: "Grocery",
    signupDescription: "Packaged food, fresh produce, and household goods",
    businessNoun: "store",
    catalogLabel: "Products",
    itemLabel: "Product",
    itemLabelPlural: "Products",
    tracksInventoryByDefault: true,
    lowStockAlerts: true,
    usesPrepTime: false,
    defaultPrepTimeMinutes: null,
    requiresFoodPermit: false,
    businessTypes: [
      {value: "grocery", label: "Grocery store"},
      {value: "market", label: "Market"},
      {value: "specialty_food", label: "Specialty food store"},
      {value: "international_grocery", label: "International grocery"},
      {value: "african_grocery", label: "African grocery store"},
      {value: "african_market", label: "African market"},
      {value: "asian_market", label: "Asian market"},
      {value: "latin_market", label: "Latin or Mexican market"},
      {value: "convenience_store", label: "Convenience store"},
      {value: "specialty_retail", label: "Specialty retail"},
      {value: "pharmacy_health", label: "Pharmacy or health store"},
      {value: "home_based", label: "Home-based business"},
      {value: "other", label: "Other"},
    ],
    cuisineTypes: [],
  },
  restaurant: {
    kind: "restaurant",
    label: "Restaurant or prepared food",
    shortLabel: "Restaurant",
    signupDescription: "Cooked meals, bakery items, and food made to order",
    businessNoun: "restaurant",
    catalogLabel: "Menu",
    itemLabel: "Menu item",
    itemLabelPlural: "Menu items",
    tracksInventoryByDefault: false,
    lowStockAlerts: false,
    usesPrepTime: true,
    defaultPrepTimeMinutes: 20,
    requiresFoodPermit: true,
    businessTypes: [
      {value: "african_restaurant", label: "African restaurant"},
      {value: "caribbean_restaurant", label: "Caribbean restaurant"},
      {value: "mexican_restaurant", label: "Mexican or Latin restaurant"},
      {value: "asian_restaurant", label: "Asian restaurant"},
      {value: "middle_eastern_restaurant", label: "Middle Eastern or Mediterranean restaurant"},
      {value: "american_restaurant", label: "American restaurant"},
      {value: "restaurant", label: "Restaurant (other cuisine)"},
      {value: "cafe", label: "Café or coffee shop"},
      {value: "bakery", label: "Bakery or desserts"},
      {value: "food_truck", label: "Food truck"},
      {value: "caterer", label: "Caterer"},
      {value: "home_based", label: "Home kitchen"},
      {value: "other", label: "Other"},
    ],
    cuisineTypes: [
      {value: "west_african", label: "West African"},
      {value: "east_african", label: "East African"},
      {value: "central_african", label: "Central African"},
      {value: "north_african", label: "North African"},
      {value: "southern_african", label: "Southern African"},
      {value: "caribbean", label: "Caribbean"},
      {value: "american", label: "American"},
      {value: "latin_american", label: "Latin American"},
      {value: "asian", label: "Asian"},
      {value: "middle_eastern", label: "Middle Eastern"},
      {value: "bakery_desserts", label: "Bakery and desserts"},
      {value: "other", label: "Other"},
    ],
  },
};

export function isStoreKind(value: unknown): value is StoreKind {
  return typeof value === "string" &&
    (STORE_KINDS as readonly string[]).includes(value);
}

/* Missing or unknown values are treated as grocery, the original kind. */
export function resolveStoreKind(value: unknown): StoreKind {
  return isStoreKind(value) ? value : DEFAULT_STORE_KIND;
}

export function storeKindConfig(value: unknown): StoreKindConfig {
  return STORE_KIND_CONFIG[resolveStoreKind(value)];
}

export function isBusinessTypeAllowed(kind: StoreKind, businessType: string): boolean {
  return STORE_KIND_CONFIG[kind].businessTypes.some((option) => option.value === businessType);
}

export function isCuisineTypeAllowed(kind: StoreKind, cuisineType: string): boolean {
  return STORE_KIND_CONFIG[kind].cuisineTypes.some((option) => option.value === cuisineType);
}

/* Every business type any kind accepts, for settings that predate kinds. */
export const ALL_BUSINESS_TYPES: string[] = [
  ...new Set(STORE_KINDS.flatMap((kind) => STORE_KIND_CONFIG[kind].businessTypes.map((option) => option.value))),
];

export function optionLabel(options: StoreKindOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

/* Whole minutes inside the allowed range, or null when invalid. */
export function normalizePrepTimeMinutes(value: unknown): number | null {
  const minutes = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isInteger(minutes)) return null;
  if (minutes < MIN_PREP_TIME_MINUTES || minutes > MAX_PREP_TIME_MINUTES) return null;
  return minutes;
}

/*
 * Which kinds of business may put items in a product category. An admin
 * sets this per category. Categories saved before this setting existed
 * are grocery categories.
 */
export function categoryStoreKinds(value: unknown): StoreKind[] {
  const kinds = Array.isArray(value) ? STORE_KINDS.filter((kind) => value.includes(kind)) : [];
  return kinds.length > 0 ? kinds : [DEFAULT_STORE_KIND];
}

/*
 * Restaurants answer "can customers order this?" with yes or no instead of
 * counting stock. Yes is saved as this stock number and no as 0, so the
 * cart, checkout, and paid-order stock checks work unchanged.
 */
export const RESTAURANT_AVAILABLE_STOCK = 9999;

export function restaurantStock(availableToOrder: boolean): number {
  return availableToOrder ? RESTAURANT_AVAILABLE_STOCK : 0;
}

/*
 * Menu item options (restaurants). An option group is a saved list of
 * choices such as "Choose your protein"; menu items attach groups by ID.
 */
export const MENU_OPTION_LIMITS = {
  groupsPerItem: 8,
  choicesPerGroup: 20,
  groupsPerStore: 100,
  nameLength: 60,
  maxChoicePrice: 100,
  specialInstructionsLength: 200,
} as const;

/** "West African" for a restaurant that says so, otherwise "Restaurant" or "Grocery". */
export function storeTypeLabel({storeKind, cuisineType}: {storeKind?: StoreKind; cuisineType?: string}): string {
  const {shortLabel, cuisineTypes} = storeKindConfig(storeKind);
  return cuisineTypes.find(({value}) => value === cuisineType && value !== "other")?.label ?? shortLabel;
}
