import raw from "@/data/school-colors.json";

/** The site's dark green (tailwind `navy-900`), used for any school without a verified colour. */
export const DEFAULT_SCHOOL_COLOR = "#10291c";

/** WCAG AA for normal-size text. */
export const MIN_WHITE_CONTRAST = 4.5;

interface SchoolColorEntry {
  hex: string;
  name: string;
  source: string;
  checked: string;
}

const COLORS = (raw as { colors: Record<string, SchoolColorEntry> }).colors;

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** Contrast ratio of white text on `hex` (#rrggbb). */
export function whiteContrast(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const L = 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
  return 1.05 / (L + 0.05);
}

/**
 * The header colour for a school's card. A colour that would leave white text
 * under 4.5:1 is never used, even if someone adds one to the data: the card
 * falls back to the dark green rather than shipping unreadable text.
 */
export function schoolColor(collegeId: string): string {
  const entry = COLORS[collegeId];
  if (!entry || !/^#[0-9a-f]{6}$/i.test(entry.hex)) return DEFAULT_SCHOOL_COLOR;
  return whiteContrast(entry.hex) >= MIN_WHITE_CONTRAST ? entry.hex : DEFAULT_SCHOOL_COLOR;
}
