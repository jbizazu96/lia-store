export type HomePromotionTheme = "orange" | "green" | "blue" | "purple";
export type HomePromotionPicture = "delivery" | "discount" | "student" | "gift";

export interface HomePromotion {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetPath: string | null;
  theme: HomePromotionTheme;
  picture: HomePromotionPicture;
  startsAt: string | null;
  endsAt: string | null;
  position: number;
  isActive: boolean;
}

/* What the app's Home needs from the admin's choices. */
export interface HomeContent {
  promotions: HomePromotion[];
  /* Stores the admin took off the card at the top. */
  hiddenStoreIds: string[];
}
