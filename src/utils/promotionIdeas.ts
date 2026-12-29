import type {HomePromotionPicture, HomePromotionTheme} from "@/types/homePromotion";

/** Stands for the store's name until the admin chooses one. */
export const STORE_BLANK = "[store]";

export interface PromotionDates {
  starts: Date | null;
  ends: Date | null;
}

export interface PromotionIdea {
  name: string;
  title: string;
  /** Only promises what LIA really does. Checkout gives free delivery, never a discount. */
  message: string;
  button: string;
  picture: HomePromotionPicture;
  /** Without it, the picture's own color. */
  theme?: HomePromotionTheme;
  /** "store" asks which store. Every other promotion opens all stores. */
  opens?: "store" | "search";
  /** The words to use when it is about more than one store. */
  several?: {title: string; message: string; button: string};
  /** When it should show. Without it, the admin decides. */
  dates?: (now: Date) => PromotionDates;
  /** What to check before it shows. */
  note?: string;
}

const DAY_MS = 24 * 60 * 60_000;
const at = (year: number, month: number, day: number, end = false) => end ? new Date(year, month, day, 23, 59) : new Date(year, month, day);

/** From some days before a yearly day until its end. Next year's when this year's is over. */
export function around(before: number, dayIn: (year: number) => [month: number, day: number]) {
  return (now: Date): PromotionDates => {
    const inYear = (year: number) => {
      const [month, day] = dayIn(year);
      return {starts: at(year, month, day - before), ends: at(year, month, day, true)};
    };
    const thisYear = inYear(now.getFullYear());
    return thisYear.ends > now ? thisYear : inYear(now.getFullYear() + 1);
  };
}

/** The day of the month for, say, the 4th Thursday. Months and weekdays count from 0. */
export const nth = (year: number, month: number, weekday: number, count: number) =>
  1 + (weekday - new Date(year, month, 1).getDay() + 7) % 7 + (count - 1) * 7;

/** Friday to Sunday: this weekend while it lasts, or the next one. */
export function weekend(now: Date): PromotionDates {
  const toSunday = (7 - now.getDay()) % 7;
  const [year, month, day] = [now.getFullYear(), now.getMonth(), now.getDate()];
  return {starts: at(year, month, day + toSunday - 2), ends: at(year, month, day + toSunday, true)};
}

export const forDays = (days: number) => (now: Date): PromotionDates => {
  const last = new Date(now.getTime() + days * DAY_MS);
  return {starts: null, ends: at(last.getFullYear(), last.getMonth(), last.getDate(), true)};
};

export const PROMOTION_IDEAS: {group: string; ideas: PromotionIdea[]}[] = [
  {group: "Free delivery", ideas: [
    {name: "First order", title: "Free delivery on your first order", message: "New to LIA? Your first delivery is on us.", button: "Start your order", picture: "delivery"},
    {name: "Big orders", title: "Free delivery on big orders", message: "Get free delivery on orders of $100 or more.", button: "Shop now", picture: "delivery", theme: "green"},
    {name: "This weekend", title: "Free delivery this weekend", message: "Friday to Sunday, get free delivery on orders of $100 or more.", button: "Order now", picture: "delivery", theme: "blue", dates: weekend},
    {name: "One week only", title: "Free delivery all week", message: "For one week, get free delivery on orders of $100 or more.", button: "Order now", picture: "clock", dates: forDays(7)},
    {name: "Pickup", title: "No delivery fee with pickup", message: "Order in the app and pick it up at the store.", button: "Find a store", picture: "store"},
  ]},
  {group: "Stores and food", ideas: [
    {name: "New store", title: `New on LIA: ${STORE_BLANK}`, message: `${STORE_BLANK} is now on LIA. See what they have.`, button: "Visit the store", picture: "store", opens: "store", dates: forDays(14), several: {title: "New stores on LIA", message: "Meet the stores that just joined LIA and see what they have.", button: "See the stores"}},
    {name: "Store of the week", title: `Store of the week: ${STORE_BLANK}`, message: `Get to know ${STORE_BLANK} and order something new.`, button: "Visit the store", picture: "store", theme: "purple", opens: "store", dates: forDays(7), several: {title: "Stores of the week", message: "Get to know these stores and order something new.", button: "See the stores"}},
    {name: "Sale at a store", title: `Sale prices at ${STORE_BLANK}`, message: `Look for the lower prices at ${STORE_BLANK} while they last.`, button: "See the sale", picture: "discount", opens: "store", dates: forDays(7), note: "Check that every store you choose has products on sale now.", several: {title: "Sale prices at these stores", message: "Look for the lower prices at these stores while they last.", button: "See the sale"}},
    {name: "Fresh groceries", title: "Fresh groceries, to your door", message: "Fill your kitchen from the markets near you.", button: "Shop groceries", picture: "groceries"},
    {name: "Hot meals", title: "A hot meal without cooking", message: "Order dinner from the restaurants near you.", button: "Order dinner", picture: "meal"},
    {name: "Lunch", title: "Lunch is a tap away", message: "Order from a restaurant near you and keep going with your day.", button: "Order lunch", picture: "burger"},
    {name: "Try something new", title: "Try a new dish today", message: "Search for a dish you have never tasted.", button: "Search dishes", picture: "meal", theme: "purple", opens: "search"},
    {name: "Drinks", title: "Something cold to drink", message: "Find juices and drinks in the stores near you.", button: "Find drinks", picture: "drink", opens: "search"},
    {name: "Order ahead", title: "Order now, get it later", message: "Choose the day and time that suit you at checkout.", button: "Plan an order", picture: "clock", theme: "blue"},
  ]},
  {group: "For someone special", ideas: [
    {name: "Students", title: "Good food between classes", message: "Students, order from the stores near campus.", button: "See the stores", picture: "student", note: "Only a message: LIA has no student discount yet."},
    {name: "Families", title: "Dinner for the whole family", message: "Order enough for everyone from one store.", button: "Order dinner", picture: "meal", theme: "green"},
    {name: "Birthday", title: "A birthday to celebrate?", message: "Find the cake, the food and the drinks near you.", button: "Get ready", picture: "cake"},
    {name: "Thank you", title: "Thank you for ordering with LIA", message: "Every order helps a local store. Thank you!", button: "Order again", picture: "heart"},
  ]},
  {group: "Holidays and seasons", ideas: [
    {name: "New Year", title: "Happy New Year!", message: "Start the year with good food from the stores near you.", button: "Order now", picture: "balloons", dates: (now) => {
      /* On January 1 the party is still going. */
      const year = now.getMonth() === 0 && now.getDate() === 1 ? now.getFullYear() - 1 : now.getFullYear();
      return {starts: at(year, 11, 29), ends: at(year + 1, 0, 1, true)};
    }},
    {name: "Valentine’s Day", title: "Happy Valentine’s Day", message: "Share a meal with someone you love.", button: "Order dinner", picture: "heart", dates: around(7, () => [1, 14])},
    {name: "Ramadan", title: "Ramadan Mubarak", message: "Order what you need for iftar from the stores near you.", button: "Shop for iftar", picture: "moon", note: "The date moves each year. Choose when it starts and ends."},
    {name: "Eid", title: "Eid Mubarak", message: "Get everything ready for the celebration.", button: "Shop for Eid", picture: "moon", theme: "green", note: "The date moves each year. Choose when it starts and ends."},
    {name: "Mother’s Day", title: "Happy Mother’s Day", message: "Let her rest today. Order her favorite meal.", button: "Order for mom", picture: "heart", theme: "purple", dates: around(7, (year) => [4, nth(year, 4, 0, 2)])},
    {name: "Father’s Day", title: "Happy Father’s Day", message: "Order his favorite meal and enjoy it together.", button: "Order for dad", picture: "gift", dates: around(7, (year) => [5, nth(year, 5, 0, 3)])},
    {name: "Juneteenth", title: "Celebrate Juneteenth", message: "Enjoy food from the local stores near you.", button: "See the stores", picture: "balloons", theme: "green", dates: around(5, () => [5, 19])},
    {name: "Summer", title: "Summer is here", message: "Fruit, drinks and everything for the grill, near you.", button: "Shop now", picture: "sun"},
    {name: "Fourth of July", title: "Happy Fourth of July", message: "Get the food and drinks for the party.", button: "Get ready", picture: "balloons", theme: "blue", dates: around(5, () => [6, 4])},
    {name: "Back to school", title: "Back to school", message: "Fill the lunch boxes for the week.", button: "Shop now", picture: "student", dates: (now) => around(21, () => [8, 7])(now)},
    {name: "Thanksgiving", title: "Happy Thanksgiving", message: "Get everything for the table from the stores near you.", button: "Shop for dinner", picture: "meal", theme: "orange", dates: around(10, (year) => [10, nth(year, 10, 4, 4)])},
    {name: "Christmas", title: "Merry Christmas", message: "Order the food for your celebration.", button: "Shop now", picture: "snow", dates: around(14, () => [11, 25])},
    {name: "Winter", title: "Too cold to go out?", message: "Stay warm. We bring your order to your door.", button: "Order now", picture: "snow", theme: "purple"},
  ]},
  {group: "News", ideas: [
    {name: "New area", title: "LIA is in a new area", message: "More people can now order from their local stores.", button: "See the stores", picture: "bell", note: "Name the new area in the message."},
    {name: "App news", title: "New in the app", message: "Tell customers what is new here.", button: "Take a look", picture: "bell", theme: "purple", note: "Write your news in the message."},
    {name: "Holiday hours", title: "Holiday hours", message: "Some stores close early. Check their hours before you order.", button: "Check the hours", picture: "clock"},
  ]},
];

/** What the words promise, which decides what the form asks. */
export function promisesIn(title: string, message: string) {
  const words = `${title}. ${message}`;
  return {
    freeDelivery: /\bfree\s+(?:delivery|shipping)|\bdelivery\s+(?:is\s+)?free\b/i.test(words),
    firstOrder: /\b(?:first[ -]order|first delivery|new customers?|new to lia)\b/i.test(words),
    /** Something checkout can't take off. */
    discount: /\d\s?%|\bpercent\b|\bdiscounts?\b|\bcoupons?\b|\bpromo codes?\b|\$\s?\d[\d.,]*\s+off\b|\bcash ?back\b|\bbuy (?:one|1)\b/i.test(words),
  };
}

/** The same words with another amount, or as they were when they name none. */
export function withAmount(words: string, from: number, to: number): string {
  const shown = to % 100 ? (to / 100).toFixed(2) : String(to / 100);
  return words.replace(/\$\s?(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s?(?:\$|dollars?\b)/gi, (found: string, first?: string, second?: string) =>
    Math.round(Number((first ?? second ?? "").replace(/,/g, "")) * 100) === from ? `$${shown}` : found);
}
