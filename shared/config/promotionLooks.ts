import type {HomePromotionPicture, HomePromotionTheme} from "../types/homePromotion";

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
  /* Behind the moving part. */
  still: PictureShape[];
  /* The part the app moves. */
  moving: PictureShape[];
}

const WHITE = "#ffffff";
const YELLOW = "#fde047";
const SHADE = "#e2e8f0";
const DARK = "#1e293b";

const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/* Drawn in a square of this size. */
export const PICTURE_SIZE = 120;

export const PROMOTION_PICTURES: Record<HomePromotionPicture, PromotionPicture> = {
  /* A scooter with a delivery box, on a road. */
  delivery: {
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
};
