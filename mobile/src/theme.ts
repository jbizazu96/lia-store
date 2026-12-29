import type {TextStyle} from "react-native";

/*
 * LIA's look: white pages and LIA orange, in the same shades as the website.
 * The logo's green is a small accent only.
 */
export const colors = {
  /* Links, icons, anything chosen, and large orange areas. Safe behind white text. */
  primary: "#ca3500",
  /* Main buttons and the road. Bold or large white text only. */
  bright: "#f54a00",
  primarySoft: "#fff1e6",
  /* The dashed line on the road. */
  roadLine: "#ffd6a7",
  /* Small text on a large orange area. */
  onPrimary: "#fff7ed",
  /* Counts, offers and "New". */
  accent: "#0b5a45",
  green: "#15803d",
  red: "#b91c1c",
  /* Behind green and red words and icons. */
  greenSoft: "#f0fdf4",
  redSoft: "#fef2f2",
  text: "#0f172a",
  muted: "#5b6678",
  border: "#e2e8f0",
  /* Behind pictures and inside the search box. */
  fill: "#f7f4f1",
  surface: "#ffffff",
} as const;

/* Built into the app by app.config.ts, in weights 400 to 800. */
export const FONT = "Figtree";

/* Under buttons that float over a page. */
export const FLOATING_SHADOW = "0px 6px 18px rgba(80, 25, 0, 0.28)";

/* The page's outer margin. */
export const GUTTER = 18;

export const type = {
  /* The title above a part of a page. */
  heading: {fontSize: 21, lineHeight: 26, fontWeight: "800", letterSpacing: -0.3, color: colors.text},
} as const satisfies Record<string, TextStyle>;
