/*
 * Turns a storePublicProfiles document into a Store. Used by the website and
 * the mobile app, so both show the same store in the same way.
 */
import {resolveStoreKind} from "../config/storeKinds";
import {readOrderHours} from "./orderHours";
import {readWebsite} from "./website";
import {isStoreActive, isStoreApproved} from "./storeAvailability";
import type {Store} from "../types/store";

type PublicStoreDocument = Record<string, unknown>;

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function optionalText(value: unknown): string | undefined {
  return typeof value === "string" && value
    ? value
    : undefined;
}

function number(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : fallback;
}

function imageVariants(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string"
  ));
}

function schedule(value: unknown): Store["schedule"] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((day) => {
    if (!day || typeof day !== "object" || Array.isArray(day)) {
      return [];
    }

    const record = day as Record<string, unknown>;

    return [{
      day: text(record.day),
      open: text(record.open),
      close: text(record.close),
      isClosed: record.isClosed === true,
    }];
  });
}

export function mapStoreDocument(
  storeId: string,
  data: PublicStoreDocument
): Store {
  return {
    id: storeId,
    /* Ownership and onboarding data never leave the callable boundary. */
    ownerId: "",

    name: text(data.name),
    description: text(data.description),

    phone: text(data.phone),
    email: text(data.email),

    address: text(data.address),
    city: text(data.city),
    state: text(data.state),
    zip: text(data.zip),
    country: optionalText(data.country),

    latitude: number(data.latitude),
    longitude: number(data.longitude),
    placeId: text(data.placeId),
    formattedAddress: text(data.formattedAddress),

    logoUrl: text(data.logoUrl),
    bannerUrl: text(data.bannerUrl),
    logoImageVariants: imageVariants(data.logoImageVariants),
    bannerImageVariants: imageVariants(data.bannerImageVariants),

    category: optionalText(data.category),
    storeKind: resolveStoreKind(data.storeKind),
    cuisineType: optionalText(data.cuisineType),
    rating: typeof data.rating === "number"
      ? number(data.rating)
      : undefined,
    reviewCount: typeof data.reviewCount === "number"
      ? Math.max(0, Math.floor(number(data.reviewCount)))
      : 0,

    distance: typeof data.distance === "number"
      ? number(data.distance)
      : undefined,
    deliveryFee: typeof data.deliveryFee === "number"
      ? number(data.deliveryFee)
      : undefined,

    minimumOrder: number(data.minimumOrder, 20),
    pickupEnabled: data.pickupEnabled === true,
    pickupPreparationMinutes: Math.min(
      240,
      Math.max(5, Math.round(number(data.pickupPreparationMinutes, 30))),
    ),
    pickupInstructions: optionalText(data.pickupInstructions),
    scheduledPickupEnabled: data.scheduledPickupEnabled === true,
    scheduledDeliveryEnabled: data.scheduledDeliveryEnabled === true,
    scheduledOrdersPerSlot: Math.min(100, Math.max(1, Math.round(number(data.scheduledOrdersPerSlot, 5)))),
    fulfillmentTimezone: optionalText(data.fulfillmentTimezone) || "America/Chicago",

    isApproved: isStoreApproved(data),
    isActive: isStoreActive(data),
    onboardingCompleted: false,
    onboardingStep: undefined,
    owner: undefined,
    isOpen: data.isOpen === true,
    schedule: schedule(data.schedule),
    orderHours: readOrderHours(data.orderHours),
    websiteUrl: readWebsite(data.websiteUrl) || undefined,

    createdAt: "",
    updatedAt: text(data.updatedAt),

    stripeAccountId: undefined,
    stripeConnectApiVersion: undefined,

    businessType: undefined,
    registeredName: undefined,
    ein: undefined,
    businessStructure: undefined,
    photoIdUrl: undefined,
    storeFrontUrl: undefined,
    storeInsideUrl: undefined,

    stripeEmail: undefined,
    stripePhone: undefined,
    stripeBusinessType: undefined,
    stripeAccountType: undefined,
  };
}
