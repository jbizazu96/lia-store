import type {HomePromotion, HomePromotionPicture} from "@/types/homePromotion";

export type BannerStatus = "live" | "scheduled" | "ended" | "off";
export type BannerDraft = Omit<HomePromotion, "id">;

/** What customers see now. Follows the server's own rule. */
export function bannerStatus(banner: Pick<HomePromotion, "isActive" | "startsAt" | "endsAt">, now = Date.now()): BannerStatus {
  /* The server turns a promotion off when it ends. */
  if (banner.endsAt && new Date(banner.endsAt).getTime() <= now) return "ended";
  if (!banner.isActive) return "off";
  if (banner.startsAt && new Date(banner.startsAt).getTime() > now) return "scheduled";
  return "live";
}

/** A saved time as a date-and-time field shows it, in this device's time zone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

export function fromLocalInput(value: string): string | null {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
}

/** The store or product page in a pasted link, or null. The app opens no other kind of page from a banner. */
export function pageFromLink(link: string): string | null {
  const path = link.trim().replace(/^https?:\/\/[^/]+/i, "").replace(/[?#].*$/, "").replace(/\/$/, "");
  return /^\/(store|product)\/[\w-]+$/.test(path) ? path : null;
}

/** The banners whose place changes when one moves up or down. */
export function movedBanners(banners: HomePromotion[], id: string, step: -1 | 1): HomePromotion[] {
  const from = banners.findIndex((banner) => banner.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= banners.length) return [];
  const next = [...banners];
  [next[from], next[to]] = [next[to], next[from]];
  return next.flatMap((banner, position) => banner.position === position ? [] : [{...banner, position}]);
}

/* The first line that fits wins, so what is special comes before what is general. */
const TITLE_WORDS: [HomePromotionPicture, RegExp][] = [
  ["student", /\b(student|college|campus|universit|school|graduat|class(es)?\b)/],
  ["cake", /\b(birthday|anniversar|cake|dessert|pastr|baker|sweet)/],
  ["moon", /\b(ramadan|eid|iftar|moon|night)/],
  ["meal", /\b(thanksgiving|turkey)/],
  ["snow", /\b(winter|christmas|xmas|snow|holiday)/],
  ["sun", /\b(summer|spring|sun(ny|shine)?\b)/],
  ["heart", /\b(valentine|mother|father|love|thank)/],
  ["balloons", /\b(new year|celebrat|party|independence|grand opening|welcome|juneteenth)/],
  ["delivery", /\b(deliver|shipping|driver)/],
  ["clock", /\b(limited|last chance|today only|hurry|flash|hours?\b|weekend|ends\b)/],
  ["burger", /\b(burger|sandwich|fries|fast food)/],
  ["drink", /\b(drink|juice|coffee|tea\b|soda|smoothie)/],
  ["coin", /\b(sav(e|ing)|cash|credit|reward|point|money)|\$/],
  ["discount", /\b(discount|percent|off\b|sale|deal|coupon|promo code|price|first order)|%/],
  ["gift", /\b(gift|free|bonus|surprise|win\b)/],
  ["groceries", /\b(grocer|fresh|fruit|vegetable|produce|plantain|market)/],
  ["meal", /\b(meal|dinner|lunch|breakfast|food|dish|rice|soup|cook|hot\b|eat)/],
  ["store", /\b(store|shop|restaurant|open)/],
  ["bell", /\b(new|news|now|update|announc)/],
];

/** The server decides the same way until an admin chooses. */
export const isAboutFirstOrder = (title: string) => /\bfirst[ -]order/i.test(title);

/** The picture that suits a title, by its words. */
export function pictureForTitle(title: string): HomePromotionPicture {
  const words = title.toLowerCase();
  return TITLE_WORDS.find(([, pattern]) => pattern.test(words))?.[0] ?? "gift";
}
