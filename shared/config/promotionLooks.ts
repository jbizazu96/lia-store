import type {HomePromotionPicture, HomePromotionTheme} from "../types/homePromotion";
import type {PromotionMotion} from "./promotionMotion";

/* The look of a promotion, for the app's Home and the preview in the admin. */

/* From the dark side, behind the words, to the bright side. White text is safe on the dark one. */
export const PROMOTION_COLORS: Record<HomePromotionTheme, {dark: string; bright: string}> = {
  orange: {dark: "#ca3500", bright: "#ff7a1a"},
  green: {dark: "#046c4e", bright: "#12b981"},
  blue: {dark: "#1d4ed8", bright: "#38a5f8"},
  purple: {dark: "#6d28d9", bright: "#d946ef"},
};

export interface PictureShape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
}

interface PromotionPicture {
  /* Its name in the admin. */
  label: string;
  /* The color that suits it, until the admin chooses one. */
  theme: HomePromotionTheme;
  /* How the moving part moves; see promotionMotion.ts. */
  motion: PromotionMotion;
  /* The point it turns and stretches around. */
  origin: {x: number; y: number};
  /* From back to front. */
  still: PictureShape[];
  moving: PictureShape[];
  front?: PictureShape[];
}

const WHITE = "#ffffff";
const YELLOW = "#fde047";
const SHADE = "#e2e8f0";
const DARK = "#1e293b";

const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;


/* Lines around a point, like the hours on a clock. */
const rays = (count: number, from: number, to: number, x = 60, y = 60) => Array.from({length: count}, (_, index) => {
  const angle = (index / count) * 2 * Math.PI;
  const at = (distance: number) => `${(x + Math.sin(angle) * distance).toFixed(1)} ${(y - Math.cos(angle) * distance).toFixed(1)}`;
  return `M${at(from)} L${at(to)}`;
}).join(" ");

/* The small arms of a snowflake. */
const flakeArms = () => Array.from({length: 6}, (_, index) => {
  const at = (angle: number, distance: number) => `${(60 + Math.sin(angle) * distance).toFixed(1)} ${(60 - Math.cos(angle) * distance).toFixed(1)}`;
  const angle = (index / 6) * 2 * Math.PI;
  return `M${at(angle - 0.36, 42)} L${at(angle, 28)} L${at(angle + 0.36, 42)}`;
}).join(" ");

const SHADOW: PictureShape = {d: "M34 111 a26 4.5 0 1 0 52 0 a26 4.5 0 1 0 -52 0Z", fill: "rgba(0, 0, 0, 0.16)"};
const BUN = "#f5b04c";
const PINK = "#f9a8d4";
const GREEN = "#4ade80";
const GOLD = "#eab308";

/* Drawn in a square of this size. */
export const PICTURE_SIZE = 120;

export const PROMOTION_PICTURES: Record<HomePromotionPicture, PromotionPicture> = {
  /* A scooter with a delivery box, on a road. */
  delivery: {
    label: "Delivery",
    theme: "orange",
    motion: "ride",
    origin: {x: 60, y: 100},
    still: [{d: "M-10 104 H130", stroke: "rgba(255, 255, 255, 0.28)", width: 16}],
    moving: [
      {d: "M80 46 L90 88", stroke: SHADE, width: 6},
      {d: "M24 84 C24 72 32 71 46 71 H58 L65 82 H75 L81 46", stroke: WHITE, width: 10},
      {d: "M72 41 H86", stroke: DARK, width: 5},
      {d: "M18 34 H46 A5 5 0 0 1 51 39 V60 A5 5 0 0 1 46 65 H18 A5 5 0 0 1 13 60 V39 A5 5 0 0 1 18 34Z", fill: YELLOW},
      {d: "M13 46 H51", stroke: "#eab308", width: 3},
      {d: circle(88, 53, 4.5), fill: YELLOW},
      {d: circle(32, 90, 12), fill: DARK},
      {d: circle(32, 90, 4.5), fill: WHITE},
      {d: circle(91, 90, 12), fill: DARK},
      {d: circle(91, 90, 4.5), fill: WHITE},
    ],
  },
  /* A price tag on a string. */
  discount: {
    label: "Discount",
    theme: "green",
    motion: "swing",
    origin: {x: 60, y: 9},
    still: [{d: circle(60, 9, 5), fill: WHITE}],
    moving: [
      {d: "M60 9 V42", stroke: WHITE, width: 3},
      {d: "M54 30 H66 L90 50 V102 A8 8 0 0 1 82 110 H38 A8 8 0 0 1 30 102 V50Z", fill: YELLOW},
      {d: circle(60, 45, 5), fill: DARK},
      {d: "M74 66 L46 96", stroke: DARK, width: 6},
      {d: circle(48, 71, 6), stroke: DARK, width: 5},
      {d: circle(72, 92, 6), stroke: DARK, width: 5},
    ],
  },
  /* A graduation cap. */
  student: {
    label: "Students",
    theme: "blue",
    motion: "toss",
    origin: {x: 60, y: 58},
    still: [{d: "M34 110 a26 5 0 1 0 52 0 a26 5 0 1 0 -52 0Z", fill: "rgba(0, 0, 0, 0.16)"}],
    moving: [
      {d: "M32 58 V80 C32 93 88 93 88 80 V58 L60 70Z", fill: SHADE},
      {d: "M60 26 L112 48 L60 70 L8 48Z", fill: WHITE},
      {d: "M60 48 L99 54 V78", stroke: YELLOW, width: 4},
      {d: circle(60, 48, 4), fill: YELLOW},
      {d: "M94 78 H104 L106 94 H92Z", fill: YELLOW},
    ],
  },
  /* A present; its lid is the moving part. */
  gift: {
    label: "Gift",
    theme: "purple",
    motion: "lid",
    origin: {x: 20, y: 58},
    still: [
      {d: "M24 56 H96 V102 A8 8 0 0 1 88 110 H32 A8 8 0 0 1 24 102Z", fill: SHADE},
      {d: "M52 56 H68 V110 H52Z", fill: YELLOW},
    ],
    moving: [
      {d: "M60 38 C42 10 22 26 36 35 C44 40 60 38 60 38 C78 10 98 26 84 35 C76 40 60 38 60 38Z", stroke: YELLOW, width: 6},
      {d: "M20 38 H100 A4 4 0 0 1 104 42 V58 H16 V42 A4 4 0 0 1 20 38Z", fill: WHITE},
      {d: "M52 38 H68 V58 H52Z", fill: YELLOW},
    ],
  },
  store: {
    label: "Store",
    theme: "orange",
    motion: "bounce",
    origin: {x: 60, y: 106},
    still: [SHADOW],
    moving: [
      {d: "M24 50 H96 V106 H24Z", fill: WHITE},
      {d: "M64 70 H84 V106 H64Z", fill: DARK},
      {d: "M34 70 H56 V89 H34Z", fill: "#93c5fd"},
      {d: "M22 26 H98 L106 52 H14Z", fill: YELLOW},
      {d: "M41 26 H60 V52 H37Z M79 26 H98 L106 52 H83Z", fill: SHADE},
      {d: "M14 52 a11.5 9 0 0 0 23 0Z M60 52 a11.5 9 0 0 0 23 0Z", fill: YELLOW},
      {d: "M37 52 a11.5 9 0 0 0 23 0Z M83 52 a11.5 9 0 0 0 23 0Z", fill: SHADE},
    ],
  },
  groceries: {
    label: "Groceries",
    theme: "green",
    motion: "bounce",
    origin: {x: 60, y: 70},
    still: [SHADOW],
    moving: [
      {d: "M72 70 L86 24 a8 8 0 0 1 15 5 L88 74Z", fill: "#d9a35f"},
      {d: "M86 34 l8 5 M82 46 l8 5", stroke: "#a16207", width: 3},
      {d: circle(64, 40, 13), fill: GREEN},
      {d: circle(56, 52, 12), fill: "#86efac"},
      {d: circle(37, 50, 15), fill: "#ef4444"},
      {d: "M37 36 C37 30 40 27 45 26", stroke: "#7c2d12", width: 4},
    ],
    front: [
      {d: "M20 60 H100 L92 102 a8 8 0 0 1 -8 7 H36 a8 8 0 0 1 -8 -7Z", fill: YELLOW},
      {d: "M42 72 L45 98 M60 72 V98 M78 72 L75 98", stroke: GOLD, width: 5},
      {d: "M17 60 H103", stroke: WHITE, width: 9},
    ],
  },
  meal: {
    label: "Hot meal",
    theme: "orange",
    motion: "steam",
    origin: {x: 60, y: 40},
    still: [
      {d: "M24 70 C28 52 44 52 52 58 C60 46 78 48 82 58 C92 56 96 62 96 70Z", fill: "#f59e0b"},
      {d: circle(46, 60, 6), fill: GREEN},
      {d: circle(70, 57, 7), fill: "#ef4444"},
      {d: "M15 68 H105 C105 92 86 106 60 106 C34 106 15 92 15 68Z", fill: WHITE},
      {d: "M22 80 H98", stroke: YELLOW, width: 6},
      {d: "M46 109 H74", stroke: SHADE, width: 6},
    ],
    moving: [{d: "M42 42 C34 34 50 28 42 18 M60 38 C52 30 68 22 60 12 M78 42 C70 34 86 28 78 18", stroke: WHITE, width: 5}],
  },
  burger: {
    label: "Burger",
    theme: "purple",
    motion: "lid",
    origin: {x: 22, y: 62},
    still: [
      {d: "M20 92 H100 V95 a12 12 0 0 1 -12 12 H32 a12 12 0 0 1 -12 -12Z", fill: BUN},
      {d: "M27 82 H93", stroke: "#7c2d12", width: 13},
      {d: "M34 73 H86 L72 84Z", fill: YELLOW},
      {d: "M19 69 q8 8 16.4 0 t16.4 0 t16.4 0 t16.4 0 t16.4 0", stroke: GREEN, width: 7},
    ],
    moving: [
      {d: "M20 62 C20 36 38 26 60 26 C82 26 100 36 100 62Z", fill: BUN},
      {d: "M42 44 l4 -2 M60 37 h4 M77 45 l3 3 M54 52 h4", stroke: WHITE, width: 4},
    ],
  },
  drink: {
    label: "Drink",
    theme: "blue",
    motion: "swing",
    origin: {x: 60, y: 108},
    still: [SHADOW],
    moving: [
      {d: "M64 34 L72 9 H86", stroke: YELLOW, width: 6},
      {d: "M32 36 H88 L81 101 a8 8 0 0 1 -8 7 H47 a8 8 0 0 1 -8 -7Z", fill: WHITE},
      {d: "M34.6 60 H85.4 L82.6 86 H37.4Z", fill: "#fb923c"},
      {d: circle(60, 73, 7), fill: YELLOW},
      {d: "M29 35 H91", stroke: SHADE, width: 9},
    ],
  },
  cake: {
    label: "Birthday cake",
    theme: "purple",
    motion: "flicker",
    origin: {x: 60, y: 34},
    still: [
      {d: "M38 58 V41 M60 58 V37 M82 58 V41", stroke: "#93c5fd", width: 7},
      {d: "M22 74 H98 V107 H22Z", fill: PINK},
      {d: "M22 64 a8 8 0 0 1 8 -8 H90 a8 8 0 0 1 8 8 V76 a9.5 9 0 0 1 -19 0 a9.5 9 0 0 1 -19 0 a9.5 9 0 0 1 -19 0 a9.5 9 0 0 1 -19 0Z", fill: WHITE},
      {d: "M14 109 H106", stroke: SHADE, width: 6},
    ],
    moving: [{d: "M38 17 C45 26 46 32 38 36 C30 32 31 26 38 17Z M60 13 C67 22 68 28 60 32 C52 28 53 22 60 13Z M82 17 C89 26 90 32 82 36 C74 32 75 26 82 17Z", fill: YELLOW}],
  },
  heart: {
    label: "Love",
    theme: "purple",
    motion: "beat",
    origin: {x: 60, y: 60},
    still: [SHADOW],
    moving: [
      {d: "M60 100 C22 74 14 57 14 43 C14 28 25 18 38 18 C48 18 56 24 60 33 C64 24 72 18 82 18 C95 18 106 28 106 43 C106 57 98 74 60 100Z", fill: "#fb4d6d", stroke: WHITE, width: 6},
      {d: "M29 43 C29 36 33 32 39 32", stroke: WHITE, width: 5},
    ],
  },
  balloons: {
    label: "Party",
    theme: "blue",
    motion: "float",
    origin: {x: 60, y: 108},
    still: [],
    moving: [
      {d: "M38 62 C40 82 54 90 60 110 M82 70 C80 88 66 94 60 110", stroke: WHITE, width: 2.5},
      {d: "M82 24 C96 24 104 35 104 47 C104 60 92 70 82 70 C72 70 60 60 60 47 C60 35 68 24 82 24Z M78 76 H86 L82 68Z", fill: "#fb7185"},
      {d: "M38 14 C53 14 62 26 62 39 C62 52 49 63 38 63 C27 63 14 52 14 39 C14 26 23 14 38 14Z M34 69 H42 L38 61Z", fill: YELLOW},
      {d: "M24 37 C24 30 28 25 34 23 M71 45 C71 39 74 35 79 33", stroke: WHITE, width: 4},
    ],
  },
  snow: {
    label: "Winter",
    theme: "blue",
    motion: "turn",
    origin: {x: 60, y: 60},
    still: [],
    moving: [
      {d: rays(6, 0, 48), stroke: WHITE, width: 6},
      {d: flakeArms(), stroke: WHITE, width: 5},
      {d: circle(60, 60, 7), fill: YELLOW},
    ],
  },
  sun: {
    label: "Summer",
    theme: "orange",
    motion: "turn",
    origin: {x: 60, y: 60},
    still: [],
    moving: [{d: rays(8, 38, 50), stroke: YELLOW, width: 8}],
    front: [
      {d: circle(60, 60, 27), fill: YELLOW},
      {d: `${circle(51, 56, 3)} ${circle(69, 56, 3)}`, fill: DARK},
      {d: "M50 66 C54 73 66 73 70 66", stroke: DARK, width: 4},
    ],
  },
  moon: {
    label: "Moon and star",
    theme: "purple",
    motion: "float",
    origin: {x: 60, y: 60},
    still: [],
    moving: [
      {d: "M70 14 A47 47 0 1 0 104 82 A40 40 0 0 1 70 14Z", fill: YELLOW},
      {d: "M92 30 L96 41 L108 41.5 L98.5 48.5 L102 60 L92 53 L82 60 L85.5 48.5 L76 41.5 L88 41Z", fill: WHITE},
    ],
  },
  clock: {
    label: "Limited time",
    theme: "purple",
    motion: "spin",
    origin: {x: 60, y: 62},
    still: [
      {d: circle(60, 62, 44), fill: WHITE, stroke: YELLOW, width: 9},
      {d: rays(12, 32, 33, 60, 62), stroke: "#94a3b8", width: 4},
      {d: "M60 62 L76 71", stroke: DARK, width: 7},
    ],
    moving: [{d: "M60 62 V36", stroke: "#ef4444", width: 5}],
    front: [{d: circle(60, 62, 5), fill: DARK}],
  },
  bell: {
    label: "News",
    theme: "blue",
    motion: "ring",
    origin: {x: 60, y: 12},
    still: [],
    moving: [
      {d: "M47 92 a13 13 0 0 0 26 0Z", fill: WHITE},
      {d: circle(60, 14, 6), fill: YELLOW},
      {d: "M60 17 C41 17 32 32 32 50 C32 72 24 78 18 88 H102 C96 78 88 72 88 50 C88 32 79 17 60 17Z", fill: YELLOW},
      {d: "M44 50 C44 40 48 33 55 30", stroke: WHITE, width: 5},
    ],
  },
  coin: {
    label: "Savings",
    theme: "green",
    motion: "flip",
    origin: {x: 60, y: 58},
    still: [SHADOW],
    moving: [
      {d: circle(60, 58, 44), fill: YELLOW},
      {d: circle(60, 58, 34), stroke: GOLD, width: 4},
      {d: "M73 47 C71 40 66 38 60 38 C52 38 47 42 47 48 C47 62 74 54 74 68 C74 75 68 78 60 78 C53 78 47 75 46 69 M60 31 V85", stroke: "#92400e", width: 6},
    ],
  },
};
