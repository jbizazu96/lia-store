/*
|--------------------------------------------------------------------------
| Home Promotion Banners
|--------------------------------------------------------------------------
|
| Admins manage home-page promotion content through these protected
| callables, and choose which stores the card at the top of Home shows.
| Customer reads receive only active, customer-safe data.
|
*/

import * as admin from "firebase-admin";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {requireAdminPermission} from "../admin/adminAuthorizationService";
import {writeAdminAuditLog} from "../admin/adminAuditLogService";
import {HIGHEST_FREE_DELIVERY_CENTS, LOWEST_FREE_DELIVERY_CENTS} from "../common/promotionOffer";
import {isFirstOrder} from "../payment/checkout/firstOrderDelivery";
import {freeDeliveryFromCents, isFirstOrderOnly, isShowing} from "../services/freeDeliveryPromotion";
import {announceHomeChange} from "../services/homeSignal";

if (admin.apps.length === 0) admin.initializeApp();
const db = getFirestore("default");
const THEMES = ["orange", "green", "blue", "purple"] as const;
type PromotionTheme = typeof THEMES[number];
/* The same list as HOME_PROMOTION_PICTURES in shared/types/homePromotion.ts. */
const PICTURES = [
  "delivery", "discount", "student", "gift", "store", "groceries", "meal", "burger", "drink",
  "cake", "heart", "balloons", "snow", "sun", "moon", "clock", "bell", "coin",
] as const;
type PromotionPicture = typeof PICTURES[number];
/* For promotions saved before pictures could be chosen. */
const THEME_PICTURES: Record<PromotionTheme, PromotionPicture> = {orange: "delivery", green: "discount", blue: "gift", purple: "discount"};
/* The same as MOST_PROMOTION_STORES in shared/types/homePromotion.ts. */
const MOST_STORES = 50;
/* The same as in shared/types/homePromotion.ts; a test compares them. */
const DEFAULT_LAYOUT = {cardSeconds: 4, cardsPerRow: 3};
const LAYOUT_LIMITS = {cardSeconds: [2, 10], cardsPerRow: [1, 6]};
const layoutSettings = () => db.collection("settings").doc("homePromotions");
const topCard = () => db.collection("settings").doc("homeTopCard");

function text(value: unknown, maximum: number): string {
  return typeof value === "string" ? value.trim().slice(0, maximum) : "";
}

function date(value: unknown, name: string): string | null {
  const input = text(value, 64);
  if (!input) return null;
  if (Number.isNaN(new Date(input).getTime())) {
    throw new HttpsError("invalid-argument", `${name} must be a valid date.`);
  }
  return new Date(input).toISOString();
}

function storeIdsOf(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === "string" && /^[\w-]{1,128}$/.test(id)))] : [];
}

function promotionData(value: unknown) {
  const input = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const title = text(input.title, 80);
  const subtitle = text(input.subtitle, 180);
  const ctaLabel = text(input.ctaLabel, 40) || "Shop now";
  const targetPath = text(input.targetPath, 240);
  const theme = text(input.theme, 20) as PromotionTheme;
  const picture = PICTURES.find((name) => name === input.picture) ?? THEME_PICTURES[theme];
  const startsAt = date(input.startsAt, "Start date");
  const endsAt = date(input.endsAt, "End date");
  const position = Number(input.position);

  if (!title || !subtitle || !THEMES.includes(theme) ||
    !Number.isInteger(position) || position < 0 || position > 1_000) {
    throw new HttpsError("invalid-argument", "Complete the banner title, message, theme, and position.");
  }
  if (targetPath && (!targetPath.startsWith("/") || targetPath.startsWith("//"))) {
    throw new HttpsError("invalid-argument", "Banner links must point to a path inside LIA.");
  }
  const storeIds = storeIdsOf(input.storeIds);
  if (storeIds.length > MOST_STORES) throw new HttpsError("invalid-argument", `Choose up to ${MOST_STORES} stores.`);
  if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
    throw new HttpsError("invalid-argument", "The end date must be after the start date.");
  }

  const freeFrom = freeDeliveryFromCents({...input, title, subtitle});
  if (freeFrom !== null && (!Number.isInteger(freeFrom) || freeFrom < LOWEST_FREE_DELIVERY_CENTS || freeFrom > HIGHEST_FREE_DELIVERY_CENTS)) {
    throw new HttpsError("invalid-argument", "Free delivery must start between $1 and $1,000.");
  }

  return {title, subtitle, ctaLabel, targetPath: targetPath || null, storeIds, theme, picture, startsAt, endsAt, position, isActive: input.isActive === true, firstOrderOnly: isFirstOrderOnly({...input, title}), freeDeliveryFromCents: freeFrom};
}

function toClient(id: string, data: Record<string, unknown>) {
  const theme = THEMES.find((name) => name === data.theme) ?? "orange";
  return {
    id,
    title: text(data.title, 80),
    subtitle: text(data.subtitle, 180),
    ctaLabel: text(data.ctaLabel, 40) || "Shop now",
    targetPath: text(data.targetPath, 240) || null,
    storeIds: storeIdsOf(data.storeIds),
    theme,
    picture: PICTURES.find((name) => name === data.picture) ?? THEME_PICTURES[theme],
    startsAt: text(data.startsAt, 64) || null,
    endsAt: text(data.endsAt, 64) || null,
    position: typeof data.position === "number" ? data.position : 0,
    isActive: data.isActive === true,
    firstOrderOnly: isFirstOrderOnly(data),
    freeDeliveryFromCents: freeDeliveryFromCents(data),
  };
}

function layoutNumber(value: unknown, name: keyof typeof DEFAULT_LAYOUT): number | null {
  const [least, most] = LAYOUT_LIMITS[name];
  return Number.isInteger(value) && Number(value) >= least && Number(value) <= most ? Number(value) : null;
}

function layoutOf(data: Record<string, unknown> | undefined) {
  return {
    cardSeconds: layoutNumber(data?.cardSeconds, "cardSeconds") ?? DEFAULT_LAYOUT.cardSeconds,
    cardsPerRow: layoutNumber(data?.cardsPerRow, "cardsPerRow") ?? DEFAULT_LAYOUT.cardsPerRow,
  };
}

function hiddenStoreIds(data: Record<string, unknown> | undefined): string[] {
  return Array.isArray(data?.hiddenStoreIds) ? data.hiddenStoreIds.filter((id): id is string => typeof id === "string") : [];
}

export const getAdminHomePromotions = onCall({region: "us-central1"}, async (request) => {
  await requireAdminPermission(request, "promotions");
  const [snapshots, layout] = await Promise.all([
    db.collection("homePromotions").orderBy("position").limit(100).get(),
    layoutSettings().get(),
  ]);
  return {promotions: snapshots.docs.map((item) => toClient(item.id, item.data())), layout: layoutOf(layout.data())};
});

/* How fast the cards take turns, and how many go in a row. */
export const saveAdminHomePromotionLayout = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireAdminPermission(request, "promotions", "write");
  const input = (request.data ?? {}) as Record<string, unknown>;
  const cardSeconds = layoutNumber(input.cardSeconds, "cardSeconds");
  const cardsPerRow = layoutNumber(input.cardsPerRow, "cardsPerRow");
  if (cardSeconds === null || cardsPerRow === null) throw new HttpsError("invalid-argument", "Choose the speed and how many cards go in a row.");
  await layoutSettings().set({cardSeconds, cardsPerRow, updatedAt: FieldValue.serverTimestamp(), updatedBy: administrator.uid}, {merge: true});
  await announceHomeChange();
  await writeAdminAuditLog(administrator, {action: "home_promotion_layout.updated", targetType: "settings", targetId: "homePromotions", details: {cardSeconds, cardsPerRow}});
  return {success: true};
});

export const saveAdminHomePromotion = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireAdminPermission(request, "promotions", "write");
  const input = (request.data ?? {}) as {id?: unknown; promotion?: unknown};
  const id = text(input.id, 128);
  const promotion = promotionData(input.promotion);
  const reference = id ? db.collection("homePromotions").doc(id) : db.collection("homePromotions").doc();
  if (id && !(await reference.get()).exists) throw new HttpsError("not-found", "Promotion banner not found.");
  await reference.set({...promotion, updatedAt: FieldValue.serverTimestamp(), updatedBy: administrator.uid, ...(id ? {} : {createdAt: FieldValue.serverTimestamp(), createdBy: administrator.uid})}, {merge: true});
  await announceHomeChange();
  await writeAdminAuditLog(administrator, {action: id ? "home_promotion.updated" : "home_promotion.created", targetType: "homePromotion", targetId: reference.id, details: {isActive: promotion.isActive, theme: promotion.theme, position: promotion.position, freeDeliveryFromCents: promotion.freeDeliveryFromCents}});
  return {id: reference.id};
});

export const deleteAdminHomePromotion = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireAdminPermission(request, "promotions", "write");
  const id = text((request.data as {id?: unknown} | undefined)?.id, 128);
  if (!id) throw new HttpsError("invalid-argument", "Promotion banner is required.");
  const reference = db.collection("homePromotions").doc(id);
  if (!(await reference.get()).exists) throw new HttpsError("not-found", "Promotion banner not found.");
  await reference.delete();
  await announceHomeChange();
  await writeAdminAuditLog(administrator, {action: "home_promotion.deleted", targetType: "homePromotion", targetId: id});
  return {success: true};
});

/* Every store customers can see. storePublicProfiles holds only those. */
export const getAdminHomeTopCard = onCall({region: "us-central1"}, async (request) => {
  await requireAdminPermission(request, "promotions");
  const [profiles, card] = await Promise.all([db.collection("storePublicProfiles").orderBy("name").get(), topCard().get()]);
  const hidden = new Set(hiddenStoreIds(card.data()));
  return {stores: profiles.docs.map((profile) => {
    const store = profile.data();
    return {id: profile.id, name: text(store.name, 200), city: text(store.city, 200), logoUrl: text(store.logoUrl, 2_000), shown: !hidden.has(profile.id)};
  })};
});

/* Stores are shown until an admin hides them, so a new store needs no work. Only the changed stores are sent. */
export const saveAdminHomeTopCard = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireAdminPermission(request, "promotions", "write");
  const {changes} = (request.data ?? {}) as {changes?: unknown};
  const entries = changes && typeof changes === "object" && !Array.isArray(changes) ? Object.entries(changes) : [];
  if (!entries.length || entries.length > 1_000 || entries.some(([id, shown]) => !/^[\w-]{1,128}$/.test(id) || typeof shown !== "boolean")) {
    throw new HttpsError("invalid-argument", "Choose which stores show.");
  }
  await db.runTransaction(async (transaction) => {
    const hidden = new Set(hiddenStoreIds((await transaction.get(topCard())).data()));
    for (const [id, shown] of entries) {
      if (shown) hidden.delete(id);
      else hidden.add(id);
    }
    transaction.set(topCard(), {hiddenStoreIds: [...hidden], updatedAt: FieldValue.serverTimestamp(), updatedBy: administrator.uid}, {merge: true});
  });
  await announceHomeChange();
  const list = (wanted: boolean) => entries.filter(([, shown]) => shown === wanted).map(([id]) => id).join(", ").slice(0, 1_000);
  await writeAdminAuditLog(administrator, {action: "home_top_card.updated", targetType: "settings", targetId: "homeTopCard", details: {turnedOn: list(true), turnedOff: list(false)}});
  return {success: true};
});

export const getCustomerHomePromotions = onCall({region: "us-central1"}, async (request) => {
  const [snapshots, card, layout] = await Promise.all([
    db.collection("homePromotions").orderBy("position").limit(100).get(),
    topCard().get(),
    layoutSettings().get(),
  ]);
  const live = snapshots.docs.map((item) => toClient(item.id, item.data())).filter((promotion) => isShowing(promotion));
  /* Someone signed out may be new. */
  const newCustomer = !request.auth || !live.some((promotion) => promotion.firstOrderOnly) || await isFirstOrder(request.auth.uid);
  const promotions = live.filter((promotion) => newCustomer || !promotion.firstOrderOnly).slice(0, 30);
  return {promotions, promotionLayout: layoutOf(layout.data()), hiddenStoreIds: hiddenStoreIds(card.data())};
});
