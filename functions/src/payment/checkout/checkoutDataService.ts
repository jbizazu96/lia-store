/*
|--------------------------------------------------------------------------
| Checkout Data Service
|--------------------------------------------------------------------------
|
| Loads and validates trusted checkout data from Firestore.
|
| Responsibilities:
|
| - Validate the requested store ID
| - Load the current store document
| - Verify the store is active
| - Verify Stripe payout readiness
| - Load every requested product
| - Verify products belong to the requested store
| - Verify products are available
| - Verify requested quantities
| - Verify sufficient stock
| - Build trusted product snapshots
| - Calculate the merchandise subtotal in integer cents
|
| This service does NOT:
|
| - Create a Stripe PaymentIntent
| - Create an order document
| - Reduce inventory
| - Notify the store
| - Create a Shipday delivery
|
| Inventory is checked here before payment creation and must be checked
| again when payment succeeds.
*/

import {
  getFirestore,
  type DocumentData,
  type DocumentSnapshot,
} from "firebase-admin/firestore";

import {
  checkoutLineKey,
  type CheckoutPaymentItemInput,
  type TrustedCheckoutItem,
  type TrustedCheckoutStore,
} from "./checkoutPaymentTypes";
import {resolveStoreKind, type StoreKind} from "../../common/storeKinds";
import {attachedOptionGroupIds, hasOwnMenuOptions} from "../../services/store/menuOptionService";
import {
  MenuChoiceError,
  applyItemOptionSettings,
  storedItemMenuOptions,
  storedItemOptionSettings,
  menuChoiceSelections,
  menuSpecialInstructions,
  resolveMenuChoices,
  storedOptionGroup,
  type StoreOptionGroup,
} from "../../services/store/optionGroupPolicy";


/*
  LIA explicitly uses the Firestore database whose ID is "default".
*/
const db =
  getFirestore("default");


/*
  Predictable checkout validation codes.

  The future callable function can translate these into safe
  HttpsError responses.
*/
export type CheckoutDataErrorCode =
  | "INVALID_STORE_ID"
  | "STORE_NOT_FOUND"
  | "STORE_UNAVAILABLE"
  | "STORE_STRIPE_NOT_READY"
  | "INVALID_ITEMS"
  | "INVALID_PRODUCT_ID"
  | "INVALID_QUANTITY"
  | "PRODUCT_NOT_FOUND"
  | "PRODUCT_STORE_MISMATCH"
  | "PRODUCT_UNAVAILABLE"
  | "INSUFFICIENT_STOCK"
  | "INVALID_PRODUCT_PRICE"
  | "PRODUCT_TAX_CLASSIFICATION_REQUIRED"
  | "PRODUCT_TAX_CLASSIFICATION_INVALID"
  | "MENU_OPTIONS_INVALID"
  | "INVALID_STORE_DATA";


/*
  Error used for expected checkout validation failures.
*/
export class CheckoutDataError extends Error {
  readonly code: CheckoutDataErrorCode;

  constructor(
    code: CheckoutDataErrorCode,
    message: string
  ) {
    super(message);

    this.name = "CheckoutDataError";
    this.code = code;
  }
}


/*
  Result returned after loading the trusted store and products.
*/
export interface TrustedCheckoutData {
  store: TrustedCheckoutStore;

  items: TrustedCheckoutItem[];

  /*
    Merchandise subtotal in integer cents.
  */
  subtotalAmount: number;
}


/*
  Safely read a required string from Firestore.
*/
function requireString(
  data: DocumentData,
  fieldName: string,
  errorMessage: string
): string {
  const value =
    data[fieldName];

  if (
    typeof value !== "string" ||
    value.trim().length === 0
  ) {
    throw new CheckoutDataError(
      "INVALID_STORE_DATA",
      errorMessage
    );
  }

  return value.trim();
}


/*
  Safely read a required finite number from Firestore.
*/
function requireNumber(
  data: DocumentData,
  fieldName: string,
  errorMessage: string
): number {
  const value =
    data[fieldName];

  if (
    typeof value !== "number" ||
    !Number.isFinite(value)
  ) {
    throw new CheckoutDataError(
      "INVALID_STORE_DATA",
      errorMessage
    );
  }

  return value;
}


/*
  Convert a trusted Firestore dollar value into integer cents.

  Example:

  4.99
      ↓
  499
*/
function dollarsToCents(
  value: unknown,
  productName: string
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    throw new CheckoutDataError(
      "INVALID_PRODUCT_PRICE",
      `${productName} has an invalid price.`
    );
  }

  const amount =
    Math.round(value * 100);

  if (
    !Number.isSafeInteger(amount) ||
    amount < 0
  ) {
    throw new CheckoutDataError(
      "INVALID_PRODUCT_PRICE",
      `${productName} has an invalid price.`
    );
  }

  return amount;
}


/*
  Get the trusted discounted price from the product document.

  Cart prices are intentionally never trusted for payment. This mirrors the
  customer promotion rules while using the current Firestore product data.
*/
function getTrustedDiscountedUnitPriceAmount(
  price: number,
  promotion: unknown,
  originalUnitPriceAmount: number
): number {
  if (
    !promotion ||
    typeof promotion !== "object"
  ) {
    return originalUnitPriceAmount;
  }

  const data =
    promotion as Record<string, unknown>;

  if (
    data.type !== "discount" ||
    data.isActive === false
  ) {
    return originalUnitPriceAmount;
  }

  const now = Date.now();

  for (const fieldName of ["startsAt", "endsAt"] as const) {
    const value = data[fieldName];

    if (value === null || value === undefined) {
      continue;
    }

    if (typeof value !== "string") {
      return originalUnitPriceAmount;
    }

    const time = Date.parse(value);

    if (
      Number.isNaN(time) ||
      (fieldName === "startsAt" && now < time) ||
      (fieldName === "endsAt" && now > time)
    ) {
      return originalUnitPriceAmount;
    }
  }

  let discountedPrice = price;

  if (
    typeof data.discountPercentage === "number" &&
    Number.isFinite(data.discountPercentage) &&
    data.discountPercentage > 0
  ) {
    discountedPrice =
      price *
      (1 - Math.min(data.discountPercentage, 100) / 100);
  } else if (
    typeof data.discountAmount === "number" &&
    Number.isFinite(data.discountAmount) &&
    data.discountAmount > 0
  ) {
    discountedPrice =
      price - data.discountAmount;
  }

  return Math.max(
    0,
    Math.round(discountedPrice * 100)
  );
}


/*
  Normalize and validate one customer product selection.
*/
function validateItemInput(
  item: CheckoutPaymentItemInput
): {
  productId: string;
  quantity: number;
  size?: {
    value: number;
    unit: string;
  } | null;
  lineId?: string;
  choices: Array<{groupId: string; choiceId: string}>;
  specialInstructions: string;
} {
  const productId =
    typeof item.productId === "string"
      ? item.productId.trim()
      : "";

  if (!productId) {
    throw new CheckoutDataError(
      "INVALID_PRODUCT_ID",
      "Every checkout item must include a valid product ID."
    );
  }

  if (
    !Number.isSafeInteger(item.quantity) ||
    item.quantity <= 0
  ) {
    throw new CheckoutDataError(
      "INVALID_QUANTITY",
      "Every checkout item must include a valid quantity."
    );
  }

  let choices: Array<{groupId: string; choiceId: string}>;
  let specialInstructions: string;

  try {
    choices = menuChoiceSelections(item.choices);
    specialInstructions = menuSpecialInstructions(item.specialInstructions);
  } catch (error) {
    throw new CheckoutDataError(
      "MENU_OPTIONS_INVALID",
      error instanceof MenuChoiceError ? error.message : "The selected options are invalid."
    );
  }

  return {
    productId,
    quantity: item.quantity,
    size: item.size ?? null,
    ...(typeof item.lineId === "string" && item.lineId && item.lineId !== productId
      ? {lineId: item.lineId}
      : {}),
    choices,
    specialInstructions,
  };
}


/*
  What checkout needs to price restaurant choices: the store's kind and
  every saved group used by the requested items.
*/
interface CheckoutMenuContext {
  storeKind: StoreKind;
  groupsById: Map<string, StoreOptionGroup>;
}


/*
  Convert the Firestore store document into the trusted checkout store
  snapshot.
*/
function mapTrustedStore(
  storeSnapshot: DocumentSnapshot
): TrustedCheckoutStore {
  if (!storeSnapshot.exists) {
    throw new CheckoutDataError(
      "STORE_NOT_FOUND",
      "The selected store no longer exists."
    );
  }

  const data =
    storeSnapshot.data();

  if (!data) {
    throw new CheckoutDataError(
      "STORE_NOT_FOUND",
      "The selected store could not be loaded."
    );
  }

  /*
    Stores must be approved for owner access and activated before they can
    receive customer orders.
  */
  if (data.isApproved !== true || data.isActive !== true) {
    throw new CheckoutDataError(
      "STORE_UNAVAILABLE",
      "The selected store is not currently accepting orders."
    );
  }

  const stripeAccountId =
    typeof data.stripeAccountId === "string"
      ? data.stripeAccountId.trim()
      : "";

  const stripeTransfersEnabled =
    data.stripeTransfersEnabled === true;

  const stripeIsReady =
    data.stripeIsReady === true;

  /*
    Prevent LIA from collecting customer payments for a store that
    cannot receive its future transfer.
  */
  if (
    !stripeAccountId ||
    !stripeTransfersEnabled ||
    !stripeIsReady ||
    data.stripeConnectApiVersion !== "v2"
  ) {
    throw new CheckoutDataError(
      "STORE_STRIPE_NOT_READY",
      "This store is not ready to receive online payments."
    );
  }

  return {
    id: storeSnapshot.id,

    ownerId: requireString(
      data,
      "ownerId",
      "The store owner information is invalid."
    ),

    name: requireString(
      data,
      "name",
      "The store name is invalid."
    ),

    address: requireString(
      data,
      "address",
      "The store address is invalid."
    ),

    city: requireString(data, "city", "The store city is invalid."),

    state: requireString(data, "state", "The store state is invalid.").toUpperCase(),

    zip: requireString(data, "zip", "The store ZIP code is invalid."),

    country: "US",

    phone: requireString(
      data,
      "phone",
      "The store phone number is invalid."
    ),

    latitude: requireNumber(
      data,
      "latitude",
      "The store latitude is invalid."
    ),

    longitude: requireNumber(
      data,
      "longitude",
      "The store longitude is invalid."
    ),

    homeZoneId: typeof data.homeZoneId === "string" && data.homeZoneId.trim()
      ? data.homeZoneId.trim()
      : null,

    serviceZoneIds: Array.isArray(data.serviceZoneIds)
      ? data.serviceZoneIds.filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      : [],

    pickupEnabled: data.pickupEnabled === true,

    pickupPreparationMinutes:
      Number.isInteger(data.pickupPreparationMinutes) && data.pickupPreparationMinutes >= 5
        ? data.pickupPreparationMinutes
        : null,

    pickupInstructions:
      typeof data.pickupInstructions === "string" && data.pickupInstructions.trim()
        ? data.pickupInstructions.trim()
        : null,
    schedule: Array.isArray(data.schedule) ? data.schedule.flatMap((entry) => {
      if (!entry || typeof entry !== "object") return [];
      const day = entry as Record<string, unknown>;
      return typeof day.day === "string" && typeof day.open === "string" && typeof day.close === "string"
        ? [{day: day.day, open: day.open, close: day.close, isClosed: day.isClosed === true}]
        : [];
    }) : [],
    scheduledPickupEnabled: data.scheduledPickupEnabled === true,
    scheduledDeliveryEnabled: data.scheduledDeliveryEnabled === true,
    scheduledOrdersPerSlot: Number.isInteger(data.scheduledOrdersPerSlot) ? Math.min(100, Math.max(1, Number(data.scheduledOrdersPerSlot))) : 5,
    fulfillmentTimezone: typeof data.fulfillmentTimezone === "string" && data.fulfillmentTimezone ? data.fulfillmentTimezone : "America/Chicago",

    stripeAccountId,

    stripeTransfersEnabled,

    stripeIsReady,
  };
}


/*
  Convert one trusted product document into an order item snapshot.
*/
function mapTrustedItem(
  productSnapshot: DocumentSnapshot,
  input: ReturnType<typeof validateItemInput>,
  expectedStoreId: string,
  /* All lines of this product together, so two lines can't overdraw stock. */
  productQuantity: number,
  menu: CheckoutMenuContext
): TrustedCheckoutItem {
  if (!productSnapshot.exists) {
    throw new CheckoutDataError(
      "PRODUCT_NOT_FOUND",
      "One of the selected products no longer exists."
    );
  }

  const product =
    productSnapshot.data();

  if (!product) {
    throw new CheckoutDataError(
      "PRODUCT_NOT_FOUND",
      "One of the selected products could not be loaded."
    );
  }

  const productName =
    typeof product.name === "string" &&
    product.name.trim().length > 0
      ? product.name.trim()
      : "Selected product";

  if (
    typeof product.storeId !== "string" ||
    product.storeId.trim() !== expectedStoreId
  ) {
    throw new CheckoutDataError(
      "PRODUCT_STORE_MISMATCH",
      `${productName} does not belong to the selected store.`
    );
  }

  if (product.isAvailable === false) {
    throw new CheckoutDataError(
      "PRODUCT_UNAVAILABLE",
      `${productName} is currently unavailable.`
    );
  }

  const availableStock =
    Number(product.stock);

  if (
    !Number.isSafeInteger(availableStock) ||
    availableStock < productQuantity
  ) {
    throw new CheckoutDataError(
      "INSUFFICIENT_STOCK",
      `${productName} does not have enough stock available.`
    );
  }

  const originalUnitPriceAmount =
    dollarsToCents(
      product.price,
      productName
    );

  /*
    Restaurant choices: always priced from the restaurant's saved groups.
    A promotion discounts the base price only; extras are added at full
    price.
  */
  let choices: NonNullable<TrustedCheckoutItem["choices"]> = [];
  let extraAmount = 0;
  /*
    The groups as this item offers them. Items keep their own copy
    (choices, prices, rule); older items still point at saved groups.
  */
  const groups = menu.storeKind !== "restaurant"
    ? []
    : hasOwnMenuOptions(product)
      ? storedItemMenuOptions(product.menuOptions)
      : applyItemOptionSettings(
      attachedOptionGroupIds(product.optionGroupIds)
        .flatMap((groupId) => {
          const group = menu.groupsById.get(groupId);
          return group ? [group] : [];
        }),
      storedItemOptionSettings(product.optionGroupSettings)
    );

  if (menu.storeKind !== "restaurant" && (input.choices.length > 0 || input.specialInstructions)) {
    throw new CheckoutDataError(
      "MENU_OPTIONS_INVALID",
      `${productName} does not take options.`
    );
  }

  if (menu.storeKind === "restaurant") {
    try {
      const resolved = resolveMenuChoices(productName, groups, input.choices);
      choices = resolved.choices;
      extraAmount = resolved.extraAmount;
    } catch (error) {
      throw new CheckoutDataError(
        "MENU_OPTIONS_INVALID",
        error instanceof MenuChoiceError ? error.message : `The options for ${productName} are invalid.`
      );
    }

    if (input.specialInstructions && product.allowSpecialInstructions === false) {
      throw new CheckoutDataError(
        "MENU_OPTIONS_INVALID",
        `${productName} does not take special instructions. Open the item and add it again.`
      );
    }
  }

  const baseUnitPriceAmount =
    getTrustedDiscountedUnitPriceAmount(
      product.price,
      product.promotion,
      originalUnitPriceAmount
    );

  const unitPriceAmount =
    baseUnitPriceAmount + extraAmount;

  const lineTotalAmount =
    unitPriceAmount *
    input.quantity;

  if (
    !Number.isSafeInteger(lineTotalAmount)
  ) {
    throw new CheckoutDataError(
      "INVALID_PRODUCT_PRICE",
      `${productName} produced an invalid checkout amount.`
    );
  }

  const taxCategoryId =
    typeof product.taxCategoryId === "string"
      ? product.taxCategoryId.trim()
      : "";

  if (!taxCategoryId) {
    throw new CheckoutDataError(
      "PRODUCT_TAX_CLASSIFICATION_REQUIRED",
      `${productName} needs a tax classification before it can be purchased.`
    );
  }

  return {
    productId: productSnapshot.id,

    storeId: expectedStoreId,

    name: productName,

    unitPriceAmount,

    originalUnitPriceAmount:
      baseUnitPriceAmount < originalUnitPriceAmount
        ? originalUnitPriceAmount + extraAmount
        : undefined,

    quantity: input.quantity,

    lineTotalAmount,

    taxCategoryId,

    /* Loaded from the Admin classification document below. */
    stripeTaxCode: "",

    imageUrl:
      typeof product.imageUrl === "string" &&
      product.imageUrl.trim().length > 0
        ? product.imageUrl.trim()
        : undefined,

    size: input.size ?? null,

    ...(input.lineId ? {lineId: input.lineId} : {}),

    ...(choices.length > 0 ? {choices} : {}),

    ...(input.specialInstructions
      ? {specialInstructions: input.specialInstructions}
      : {}),
  };
}


/*
  Load and validate the trusted checkout store and products.
*/
async function loadTrustedCheckoutData(
  storeId: string,
  requestedItems: CheckoutPaymentItemInput[]
): Promise<TrustedCheckoutData> {
  const normalizedStoreId =
    storeId.trim();

  if (!normalizedStoreId) {
    throw new CheckoutDataError(
      "INVALID_STORE_ID",
      "A valid store ID is required."
    );
  }

  if (
    !Array.isArray(requestedItems) ||
    requestedItems.length === 0
  ) {
    throw new CheckoutDataError(
      "INVALID_ITEMS",
      "Checkout must include at least one product."
    );
  }

  /*
    Normalize the browser selections before reading Firestore.
  */
  const normalizedItems =
    requestedItems.map(
      validateItemInput
    );

  /*
    Prevent duplicate lines.

    The cart combines quantities before checkout. A product may appear on
    several lines only when they differ (a restaurant dish with beef and
    the same dish with chicken); each such line has its own lineId.
    Stock is checked against all lines of a product together.
  */
  const uniqueLineKeys =
    new Set(
      normalizedItems.map(
        (item) => checkoutLineKey(item)
      )
    );

  if (
    uniqueLineKeys.size !==
    normalizedItems.length
  ) {
    throw new CheckoutDataError(
      "INVALID_ITEMS",
      "Checkout contains duplicate product entries."
    );
  }

  const quantityByProductId =
    new Map<string, number>();

  normalizedItems.forEach((item) => {
    quantityByProductId.set(
      item.productId,
      (quantityByProductId.get(item.productId) ?? 0) + item.quantity
    );
  });

  const uniqueProductIds = [
    ...quantityByProductId.keys(),
  ];

  const storeReference =
    db.collection("stores")
      .doc(normalizedStoreId);

  const productReferences =
    uniqueProductIds.map(
      (productId) =>
        db.collection("products")
          .doc(productId)
    );

  /*
    These reads are not inside a transaction because this step does not
    modify inventory.

    Inventory will be checked again inside the payment-success
    transaction before stock is reduced.
  */
  const [
    storeSnapshot,
    ...productSnapshots
  ] = await Promise.all([
    storeReference.get(),

    ...productReferences.map(
      (reference) =>
        reference.get()
    ),
  ]);

  const store =
    mapTrustedStore(
      storeSnapshot
    );

  const productsById = new Map(
    productSnapshots.map((snapshot) => [snapshot.id, snapshot])
  );

  /*
    Older restaurant items (without their own copy of their options):
    load the saved groups they point at, in one read. Groups and items are
    private store data, never taken from the browser.
  */
  const storeKind =
    resolveStoreKind(storeSnapshot.data()?.storeKind);
  const groupsById =
    new Map<string, StoreOptionGroup>();

  if (storeKind === "restaurant") {
    const groupIds = [
      ...new Set(
        productSnapshots.flatMap((snapshot) =>
          hasOwnMenuOptions(snapshot.data() ?? {})
            ? []
            : attachedOptionGroupIds(snapshot.data()?.optionGroupIds)
        )
      ),
    ];

    if (groupIds.length > 0) {
      const groupSnapshots = await db.getAll(
        ...groupIds.map((groupId) =>
          storeReference.collection("optionGroups").doc(groupId)
        )
      );

      groupSnapshots.forEach((snapshot) => {
        if (snapshot.exists) {
          groupsById.set(
            snapshot.id,
            storedOptionGroup(snapshot.id, snapshot.data() ?? {})
          );
        }
      });
    }
  }

  const mappedItems =
    normalizedItems.map(
      (item) =>
        mapTrustedItem(
          productsById.get(item.productId)!,
          item,
          normalizedStoreId,
          quantityByProductId.get(item.productId)!,
          {storeKind, groupsById}
        )
    );

  const taxCategoryIds = [
    ...new Set(mappedItems.map((item) => item.taxCategoryId)),
  ];
  const taxClassificationSnapshots = await Promise.all(
    taxCategoryIds.map((id) =>
      db.collection("productTaxClassifications").doc(id).get()
    )
  );
  const stripeTaxCodes = new Map<string, string>();

  taxClassificationSnapshots.forEach((snapshot) => {
    const classification = snapshot.data();
    const stripeTaxCode =
      typeof classification?.stripeTaxCode === "string"
        ? classification.stripeTaxCode.trim().toLowerCase()
        : "";
    if (
      !snapshot.exists ||
      classification?.isActive === false ||
      !/^txcd_[0-9]{8}$/.test(stripeTaxCode)
    ) {
      throw new CheckoutDataError(
        "PRODUCT_TAX_CLASSIFICATION_INVALID",
        "A product tax classification is unavailable. Please contact LIA support."
      );
    }
    stripeTaxCodes.set(snapshot.id, stripeTaxCode);
  });

  const items = mappedItems.map((item) => ({
    ...item,
    stripeTaxCode: stripeTaxCodes.get(item.taxCategoryId)!,
  }));

  const subtotalAmount =
    items.reduce(
      (
        runningTotal,
        item
      ) =>
        runningTotal +
        item.lineTotalAmount,
      0
    );

  if (
    !Number.isSafeInteger(
      subtotalAmount
    ) ||
    subtotalAmount <= 0
  ) {
    throw new CheckoutDataError(
      "INVALID_PRODUCT_PRICE",
      "The checkout subtotal is invalid."
    );
  }

  return {
    store,
    items,
    subtotalAmount,
  };
}


/*
  Type guard used by the future callable checkout function.
*/
export function isCheckoutDataError(
  error: unknown
): error is CheckoutDataError {
  return (
    error instanceof
    CheckoutDataError
  );
}


/*
  Stable service interface.
*/
export const checkoutDataService = {
  loadTrustedCheckoutData,
};
