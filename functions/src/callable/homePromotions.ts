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
const DEFAULT_TOP_CARD = {slideSeconds: 3, storesShown: 6};
const TOP_CARD_LIMITS = {slideSeconds: [2, 10], storesShown: [1, 6]};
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

/* A whole number inside its limits, or null. */
function wholeNumber(value: unknown, [least, most]: number[]): number | null {
  return Number.isInteger(value) && Number(value) >= least && Number(value) <= most ? Number(value) : null;
}

function layoutOf(data: Record<string, unknown> | undefined) {
  return {
    cardSeconds: wholeNumber(data?.cardSeconds, LAYOUT_LIMITS.cardSeconds) ?? DEFAULT_LAYOUT.cardSeconds,
    cardsPerRow: wholeNumber(data?.cardsPerRow, LAYOUT_LIMITS.cardsPerRow) ?? DEFAULT_LAYOUT.cardsPerRow,
  };
}

function topCardOf(data: Record<string, unknown> | undefined) {
  return {
    slideSeconds: wholeNumber(data?.slideSeconds, TOP_CARD_LIMITS.slideSeconds) ?? DEFAULT_TOP_CARD.slideSeconds,
    storesShown: wholeNumber(data?.storesShown, TOP_CARD_LIMITS.storesShown) ?? DEFAULT_TOP_CARD.storesShown,
  };
}

const isStoreId = (id: string) => /^[\w-]{1,128}$/.test(id);
const entriesOf = (value: unknown): [string, unknown][] => value && typeof value === "object" && !Array.isArray(value) ? Object.entries(value) : [];

/* When each store shows on the top card, only for stores that have dates. */
function topCardDates(data: Record<string, unknown> | undefined): Record<string, {startsAt: string | null; endsAt: string | null}> {
  return Object.fromEntries(entriesOf(data?.dates).map(([id, saved]) => {
    const {startsAt, endsAt} = (saved ?? {}) as Record<string, unknown>;
    return [id, {startsAt: text(startsAt, 64) || null, endsAt: text(endsAt, 64) || null}];
  }));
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
  const cardSeconds = wholeNumber(input.cardSeconds, LAYOUT_LIMITS.cardSeconds);
  const cardsPerRow = wholeNumber(input.cardsPerRow, LAYOUT_LIMITS.cardsPerRow);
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
  const dates = topCardDates(card.data());
  return {layout: topCardOf(card.data()), stores: profiles.docs.map((profile) => {
    const store = profile.data();
    return {id: profile.id, name: text(store.name, 200), city: text(store.city, 200), logoUrl: text(store.logoUrl, 2_000), shown: !hidden.has(profile.id), ...(dates[profile.id] ?? {startsAt: null, endsAt: null})};
  })};
});

/*
 * Stores are shown until an admin hides them, so a new store needs no work.
 * Only the changed stores and dates are sent; null takes a store's dates away.
 */
export const saveAdminHomeTopCard = onCall({region: "us-central1"}, async (request) => {
  const administrator = await requireAdminPermission(request, "promotions", "write");
  const input = (request.data ?? {}) as Record<string, unknown>;
  const changes = entriesOf(input.changes);
  if (changes.length > 1_000 || changes.some(([id, shown]) => !isStoreId(id) || typeof shown !== "boolean")) {
    throw new HttpsError("invalid-argument", "Choose which stores show.");
  }
  const dateEntries = entriesOf(input.dates);
  if (dateEntries.length > 1_000 || dateEntries.some(([id]) => !isStoreId(id))) throw new HttpsError("invalid-argument", "Choose when the stores show.");
  const dates = dateEntries.map(([id, value]) => {
    const chosen = (value ?? {}) as Record<string, unknown>;
    const startsAt = date(chosen.startsAt, "Start date");
    const endsAt = date(chosen.endsAt, "End date");
    if (startsAt && endsAt && endsAt <= startsAt) throw new HttpsError("invalid-argument", "The end date must be after the start date.");
    return {id, startsAt, endsAt};
  });
  const layout = input.layout as Record<string, unknown> | undefined;
  const slideSeconds = wholeNumber(layout?.slideSeconds, TOP_CARD_LIMITS.slideSeconds);
  const storesShown = wholeNumber(layout?.storesShown, TOP_CARD_LIMITS.storesShown);
  if (layout && (slideSeconds === null || storesShown === null)) throw new HttpsError("invalid-argument", "Choose the speed and how many stores take turns.");
  if (!changes.length && !dates.length && !layout) throw new HttpsError("invalid-argument", "There is nothing to save.");

  await db.runTransaction(async (transaction) => {
    const saved = (await transaction.get(topCard())).data();
    const hidden = new Set(hiddenStoreIds(saved));
    for (const [id, shown] of changes) {
      if (shown) hidden.delete(id);
      else hidden.add(id);
    }
    const allDates = topCardDates(saved);
    for (const {id, startsAt, endsAt} of dates) {
      if (startsAt || endsAt) allDates[id] = {startsAt, endsAt};
      else delete allDates[id];
    }
    /* The whole document, because merging would keep the dates that were taken away. */
    transaction.set(topCard(), {...saved, hiddenStoreIds: [...hidden], dates: allDates, ...(layout ? {slideSeconds, storesShown} : {}), updatedAt: FieldValue.serverTimestamp(), updatedBy: administrator.uid});
  });
  await announceHomeChange();
  const list = (ids: string[]) => ids.join(", ").slice(0, 1_000);
  await writeAdminAuditLog(administrator, {action: "home_top_card.updated", targetType: "settings", targetId: "homeTopCard", details: {
    turnedOn: list(changes.filter(([, shown]) => shown).map(([id]) => id)),
    turnedOff: list(changes.filter(([, shown]) => !shown).map(([id]) => id)),
    datesChanged: list(dates.map(({id}) => id)),
    ...(layout ? {slideSeconds, storesShown} : {}),
  }});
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
  return {promotions, promotionLayout: layoutOf(layout.data()), hiddenStoreIds: hiddenStoreIds(card.data()), topCard: topCardOf(card.data()), topCardDates: topCardDates(card.data())};
});
