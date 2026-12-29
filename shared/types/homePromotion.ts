export type HomePromotionTheme = "orange" | "green" | "blue" | "purple";
/* The server keeps the same list in functions/src/callable/homePromotions.ts; a test compares them. */
export const HOME_PROMOTION_PICTURES = [
  "delivery", "discount", "student", "gift", "store", "groceries", "meal", "burger", "drink",
  "cake", "heart", "balloons", "snow", "sun", "moon", "clock", "bell", "coin",
] as const;
export type HomePromotionPicture = typeof HOME_PROMOTION_PICTURES[number];

/* The server has the same limit. */
export const MOST_PROMOTION_STORES = 50;

export interface HomePromotion {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetPath: string | null;
  /* When it is about some stores: the button opens a list of only these. Empty for any other. */
  storeIds: string[];
  theme: HomePromotionTheme;
  picture: HomePromotionPicture;
  startsAt: string | null;
  endsAt: string | null;
  position: number;
  isActive: boolean;
  /* Disappears for a customer once they have ordered. */
  firstOrderOnly: boolean;
  /* While it shows, delivery is free from this order amount. Null for only a message. */
  freeDeliveryFromCents: number | null;
}

/* What the app's Home needs from the admin's choices. */
export interface HomeContent {
  promotions: HomePromotion[];
  /* Stores the admin took off the card at the top. */
  hiddenStoreIds: string[];
}
